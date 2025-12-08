// Update interface for vessel updates
export interface VesselUpdate {
  name?: string;
  description?: string;
  category?: string;
  image?: string;
  object?: string;
}

// Body interface for vessel creation and updates
export interface VesselBody {
  name?: string;
  description?: string;
  category?: string;
}

// Main Vessel interface for the database
export interface Vessel extends Document {
  name: string;
  description: string;
  category: string;
  image: string;
  object: string;
  registeredAt: Date;
}
