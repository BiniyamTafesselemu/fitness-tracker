import { Schema, model, Document, Types } from 'mongoose';

export type ActivityType =
  | 'running'
  | 'cycling'
  | 'swimming'
  | 'weightlifting'
  | 'yoga'
  | 'hiit'
  | 'walking'
  | 'other';

export interface IWorkout extends Document {
  user: Types.ObjectId;
  activityType: ActivityType;
  duration: number; // in minutes
  distance?: number; // in km (for cardio)
  weight?: number; // in kg (for weightlifting)
  reps?: number; // for weightlifting
  sets?: number; // for weightlifting
  calories?: number;
  date: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const workoutSchema = new Schema<IWorkout>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    activityType: {
      type: String,
      required: true,
      enum: ['running', 'cycling', 'swimming', 'weightlifting', 'yoga', 'hiit', 'walking', 'other'],
    },
    duration: {
      type: Number,
      required: true,
      min: 1,
    },
    distance: {
      type: Number,
      min: 0,
    },
    weight: {
      type: Number,
      min: 0,
    },
    reps: {
      type: Number,
      min: 0,
    },
    sets: {
      type: Number,
      min: 0,
    },
    calories: {
      type: Number,
      min: 0,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      maxlength: 500,
      trim: true,
    },
  },
  { timestamps: true }
);

// Index for efficient user workout queries sorted by date
workoutSchema.index({ user: 1, date: -1 });

export const Workout = model<IWorkout>('Workout', workoutSchema);
