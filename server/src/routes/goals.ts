import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { Goal } from '../models/Goal';
import { requireAuth } from '../middleware/auth';

const router = Router();

// All routes require authentication
router.use(requireAuth);

const goalValidation = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title is required (max 100 characters)'),
  body('type')
    .isIn(['workouts_per_week', 'total_distance', 'total_duration', 'weight_lifted', 'calories_burned'])
    .withMessage('Invalid goal type'),
  body('targetValue')
    .isFloat({ min: 1 })
    .withMessage('Target value must be at least 1'),
  body('unit')
    .trim()
    .isLength({ min: 1, max: 20 })
    .withMessage('Unit is required'),
  body('deadline')
    .isISO8601()
    .withMessage('Valid deadline date is required'),
];

// GET /api/goals - List user's goals
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const status = req.query.status as string;
    const filter: Record<string, unknown> = { user: req.userId };

    if (status && ['active', 'completed', 'expired'].includes(status)) {
      filter.status = status;
    }

    // Check for expired goals and update them
    const now = new Date();
    await Goal.updateMany(
      { user: req.userId, status: 'active', deadline: { $lt: now } },
      { $set: { status: 'expired' } }
    );

    const goals = await Goal.find(filter).sort({ createdAt: -1 }).lean();

    res.json({ goals });
  } catch (err) {
    console.error('Get goals error:', err);
    res.status(500).json({ message: 'Failed to fetch goals' });
  }
});

// GET /api/goals/summary - Get goals summary for dashboard
router.get('/summary', async (req: Request, res: Response): Promise<void> => {
  try {
    const now = new Date();

    // Update expired goals
    await Goal.updateMany(
      { user: req.userId, status: 'active', deadline: { $lt: now } },
      { $set: { status: 'expired' } }
    );

    const [activeGoals, completedCount, summary] = await Promise.all([
      Goal.find({ user: req.userId, status: 'active' }).sort({ deadline: 1 }).limit(5).lean(),
      Goal.countDocuments({ user: req.userId, status: 'completed' }),
      Goal.aggregate([
        { $match: { user: req.userId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const statusCounts = summary.reduce(
      (acc, item) => {
        acc[item._id] = item.count;
        return acc;
      },
      { active: 0, completed: 0, expired: 0 } as Record<string, number>
    );

    res.json({
      activeGoals,
      completedCount,
      statusCounts,
    });
  } catch (err) {
    console.error('Get goals summary error:', err);
    res.status(500).json({ message: 'Failed to fetch goals summary' });
  }
});

// POST /api/goals - Create a new goal
router.post('/', goalValidation, async (req: Request, res: Response): Promise<void> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(422).json({
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.type === 'field' ? e.path : 'unknown', message: e.msg })),
    });
    return;
  }

  try {
    const goal = await Goal.create({
      user: req.userId,
      ...req.body,
      currentValue: 0,
      status: 'active',
    });

    res.status(201).json({ goal });
  } catch (err) {
    console.error('Create goal error:', err);
    res.status(500).json({ message: 'Failed to create goal' });
  }
});

// PUT /api/goals/:id - Update a goal
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const allowedUpdates = ['title', 'targetValue', 'currentValue', 'deadline', 'status'];
    const updates: Record<string, unknown> = {};

    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    // Check if goal is now completed
    if (updates.currentValue !== undefined && req.body.targetValue !== undefined) {
      if ((updates.currentValue as number) >= (req.body.targetValue as number)) {
        updates.status = 'completed';
      }
    }

    const goal = await Goal.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      updates,
      { new: true, runValidators: true }
    );

    if (!goal) {
      res.status(404).json({ message: 'Goal not found' });
      return;
    }

    // Check completion after update
    if (goal.currentValue >= goal.targetValue && goal.status === 'active') {
      goal.status = 'completed';
      await goal.save();
    }

    res.json({ goal });
  } catch (err) {
    console.error('Update goal error:', err);
    res.status(500).json({ message: 'Failed to update goal' });
  }
});

// PUT /api/goals/:id/progress - Update goal progress
router.put('/:id/progress', async (req: Request, res: Response): Promise<void> => {
  try {
    const { increment } = req.body;

    if (typeof increment !== 'number') {
      res.status(400).json({ message: 'Increment value is required' });
      return;
    }

    const goal = await Goal.findOne({ _id: req.params.id, user: req.userId });

    if (!goal) {
      res.status(404).json({ message: 'Goal not found' });
      return;
    }

    if (goal.status !== 'active') {
      res.status(400).json({ message: 'Cannot update progress on a non-active goal' });
      return;
    }

    goal.currentValue = Math.max(0, goal.currentValue + increment);

    if (goal.currentValue >= goal.targetValue) {
      goal.status = 'completed';
    }

    await goal.save();

    res.json({ goal });
  } catch (err) {
    console.error('Update goal progress error:', err);
    res.status(500).json({ message: 'Failed to update goal progress' });
  }
});

// DELETE /api/goals/:id - Delete a goal
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.userId });

    if (!goal) {
      res.status(404).json({ message: 'Goal not found' });
      return;
    }

    res.json({ message: 'Goal deleted successfully' });
  } catch (err) {
    console.error('Delete goal error:', err);
    res.status(500).json({ message: 'Failed to delete goal' });
  }
});

export default router;
