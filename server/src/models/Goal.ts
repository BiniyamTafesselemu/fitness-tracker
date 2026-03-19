import { Schema, model, Document, Types } from 'mongoose';

export type GoalType =
  | 'workouts_per_week'
  | 'total_distance'
  | 'total_duration'
  | 'weight_lifted'
  | 'calories_burned';

export type GoalStatus = 'active' | 'completed' | 'expired';

export interface IGoal extends Document {
  user: Types.ObjectId;
  title: string;
  type: GoalType;
  targetValue: number;
  currentValue: number;
  unit: string;
  deadline: Date;
  status: GoalStatus;
  createdAt: Date;
  updatedAt: Date;
}

const goalSchema = new Schema<IGoal>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    type: {
      type: String,
      required: true,
      enum: ['workouts_per_week', 'total_distance', 'total_duration', 'weight_lifted', 'calories_burned'],
    },
    targetValue: {
      type: Number,
      required: true,
      min: 1,
    },
    currentValue: {
      type: Number,
      default: 0,
      min: 0,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
    },
    deadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'expired'],
      default: 'active',
    },
  },
  { timestamps: true }
);

// Index for efficient user goal queries
goalSchema.index({ user: 1, status: 1 });

export const Goal = model<IGoal>('Goal', goalSchema);
