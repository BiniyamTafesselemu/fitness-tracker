import { Router, Request, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { Workout } from '../models/Workout';
import { requireAuth } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(requireAuth);

const workoutValidation = [
  body('activityType')
    .isIn(['running', 'cycling', 'swimming', 'weightlifting', 'yoga', 'hiit', 'walking', 'other'])
    .withMessage('Invalid activity type'),
  body('duration')
    .isInt({ min: 1 })
    .withMessage('Duration must be at least 1 minute'),
  body('date')
    .isISO8601()
    .withMessage('Valid date is required'),
  body('distance')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Distance must be positive'),
  body('weight')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Weight must be positive'),
  body('reps')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Reps must be positive'),
  body('sets')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Sets must be positive'),
  body('calories')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Calories must be positive'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be under 500 characters'),
];

// GET /api/workouts - List workouts with pagination and date filtering
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
  ],
  async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = { user: req.userId };

      if (req.query.startDate || req.query.endDate) {
        filter.date = {};
        if (req.query.startDate) {
          (filter.date as Record<string, unknown>).$gte = new Date(req.query.startDate as string);
        }
        if (req.query.endDate) {
          (filter.date as Record<string, unknown>).$lte = new Date(req.query.endDate as string);
        }
      }

      const [workouts, total] = await Promise.all([
        Workout.find(filter).sort({ date: -1 }).skip(skip).limit(limit).lean(),
        Workout.countDocuments(filter),
      ]);

      res.json({
        workouts,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (err) {
      console.error('Get workouts error:', err);
      res.status(500).json({ message: 'Failed to fetch workouts' });
    }
  }
);

// GET /api/workouts/stats - Get workout statistics
router.get('/stats', async (req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [weeklyStats, monthlyStats, totalStats, recentWorkouts] = await Promise.all([
      // Weekly stats
      Workout.aggregate([
        { $match: { user: req.userId, date: { $gte: startOfWeek } } },
        {
          $group: {
            _id: null,
            totalWorkouts: { $sum: 1 },
            totalDuration: { $sum: '$duration' },
            totalDistance: { $sum: { $ifNull: ['$distance', 0] } },
            totalCalories: { $sum: { $ifNull: ['$calories', 0] } },
          },
        },
      ]),
      // Monthly stats
      Workout.aggregate([
        { $match: { user: req.userId, date: { $gte: startOfMonth } } },
        {
          $group: {
            _id: null,
            totalWorkouts: { $sum: 1 },
            totalDuration: { $sum: '$duration' },
            totalDistance: { $sum: { $ifNull: ['$distance', 0] } },
            totalCalories: { $sum: { $ifNull: ['$calories', 0] } },
          },
        },
      ]),
      // All-time stats
      Workout.aggregate([
        { $match: { user: req.userId } },
        {
          $group: {
            _id: null,
            totalWorkouts: { $sum: 1 },
            totalDuration: { $sum: '$duration' },
            totalDistance: { $sum: { $ifNull: ['$distance', 0] } },
            totalCalories: { $sum: { $ifNull: ['$calories', 0] } },
          },
        },
      ]),
      // Activity breakdown for chart
      Workout.aggregate([
        { $match: { user: req.userId, date: { $gte: startOfMonth } } },
        {
          $group: {
            _id: '$activityType',
            count: { $sum: 1 },
            totalDuration: { $sum: '$duration' },
          },
        },
        { $sort: { count: -1 } },
      ]),
    ]);

    const defaultStats = { totalWorkouts: 0, totalDuration: 0, totalDistance: 0, totalCalories: 0 };

    res.json({
      weekly: weeklyStats[0] || defaultStats,
      monthly: monthlyStats[0] || defaultStats,
      allTime: totalStats[0] || defaultStats,
      activityBreakdown: recentWorkouts,
    });
  } catch (err) {
    console.error('Get stats error:', err);
    res.status(500).json({ message: 'Failed to fetch statistics' });
  }
});

// GET /api/workouts/chart-data - Get data for charts
router.get('/chart-data', async (req: Request, res: Response): Promise<void> => {
  try {
    const days = parseInt(req.query.days as string) || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    startDate.setHours(0, 0, 0, 0);

    const dailyData = await Workout.aggregate([
      { $match: { user: req.userId, date: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          workouts: { $sum: 1 },
          duration: { $sum: '$duration' },
          distance: { $sum: { $ifNull: ['$distance', 0] } },
          calories: { $sum: { $ifNull: ['$calories', 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ dailyData });
  } catch (err) {
    console.error('Get chart data error:', err);
    res.status(500).json({ message: 'Failed to fetch chart data' });
  }
});

// POST /api/workouts - Create a new workout
router.post('/', workoutValidation, async (req: Request, res: Response): Promise<void> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.type === 'field' ? e.path : 'unknown', message: e.msg })),
    });
    return;
  }

  try {
    const workout = await Workout.create({
      user: req.userId,
      ...req.body,
    });

    res.status(201).json({ workout });
  } catch (err) {
    console.error('Create workout error:', err);
    res.status(500).json({ message: 'Failed to create workout' });
  }
});

// PUT /api/workouts/:id - Update a workout
router.put('/:id', workoutValidation, async (req: Request, res: Response): Promise<void> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.type === 'field' ? e.path : 'unknown', message: e.msg })),
    });
    return;
  }

  try {
    const workout = await Workout.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      req.body,
      { new: true, runValidators: true }
    );

    if (!workout) {
      res.status(404).json({ message: 'Workout not found' });
      return;
    }

    res.json({ workout });
  } catch (err) {
    console.error('Update workout error:', err);
    res.status(500).json({ message: 'Failed to update workout' });
  }
});

// DELETE /api/workouts/:id - Delete a workout
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const workout = await Workout.findOneAndDelete({ _id: req.params.id, user: req.userId });

    if (!workout) {
      res.status(404).json({ message: 'Workout not found' });
      return;
    }

    res.json({ message: 'Workout deleted successfully' });
  } catch (err) {
    console.error('Delete workout error:', err);
    res.status(500).json({ message: 'Failed to delete workout' });
  }
});

export default router;
