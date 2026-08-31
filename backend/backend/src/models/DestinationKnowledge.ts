import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDestinationKnowledge extends Document {
  destination: string;
  sourceFile: string;
  sourceType: string;
  data: Record<string, any>;
  status: "active" | "inactive";
  createdAt: Date;
  updatedAt: Date;
}

const DestinationKnowledgeSchema =
  new Schema<IDestinationKnowledge>(
    {
      destination: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
        index: true,
      },

      sourceFile: {
        type: String,
        required: true,
        trim: true,
      },

      sourceType: {
        type: String,
        default: "youtube",
        trim: true,
      },

      data: {
        type: Schema.Types.Mixed,
        required: true,
      },

      status: {
        type: String,
        enum: ["active", "inactive"],
        default: "active",
        index: true,
      },
    },
    {
      timestamps: true,
      collection: "destinationknowledge",
    }
  );

DestinationKnowledgeSchema.index(
  {
    destination: 1,
    sourceFile: 1,
  },
  {
    unique: true,
  }
);

export const DestinationKnowledge: Model<IDestinationKnowledge> =
  mongoose.models.DestinationKnowledge ||
  mongoose.model<IDestinationKnowledge>(
    "DestinationKnowledge",
    DestinationKnowledgeSchema
  );