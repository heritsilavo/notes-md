// Roadmap DTO - Data Transfer Object pour la couche métier
export interface RoadmapDTO {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  updatedAt?: string;
}

// RoadmapNode DTO
export interface RoadmapNodeDTO {
  id: string;
  roadmapId: string;
  title: string;
  description?: string;
  order: number;
  status: 'locked' | 'unlocked' | 'completed';
  dependencies?: string[] | null;
  createdAt: string;
  updatedAt?: string;
}
