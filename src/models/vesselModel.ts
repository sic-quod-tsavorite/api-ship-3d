// Imports
import { Schema, model } from "mongoose";

// Project imports
import { Vessel } from "../interfaces/vesselInterface";

const vesselSchema = new Schema<Vessel>({
  name: { type: String, required: true, min: 1, max: 200 },
  description: { type: String, required: false, max: 2000 },
  category: { type: String, required: false, max: 200 },
  image: { type: String, required: true },
  object: { type: String, required: true },
  registeredAt: { type: Date, required: true, default: Date.now },
});

export const vesselModel = model<Vessel>("Vessel", vesselSchema);
