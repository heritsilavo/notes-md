import RoadmapNodeModel from '../models/RoadmapNodeModel';
import { database } from '../database/index';
import RoadmapModel from '../models/RoadmapModel';
import { RoadmapDTO } from '../types/model/roadmap';
import { Q } from '@nozbe/watermelondb';

export const WatermelonRoadmapService = {
    /**
     * Récupère toutes les roadmaps
     */
    async getAll(): Promise<RoadmapDTO[]> {
        const roadmapsCollection = database.get<RoadmapModel>('roadmaps');
        const roadmaps = await roadmapsCollection.query().fetch();

        return roadmaps.map(roadmap => ({
            id: roadmap.id,
            title: roadmap.title,
            description: roadmap.description,
            createdAt: roadmap.created_at.toISOString(),
            updatedAt: roadmap.updated_at?.toISOString()
        }));
    },

    /**
     * Récupère une roadmap par son ID
     */
    async getById(id: string): Promise<RoadmapDTO | null> {
        const roadmapsCollection = database.get<RoadmapModel>('roadmaps');
        const [roadmap] = await roadmapsCollection.query(Q.where('id', id)).fetch();
        if (!roadmap) return null;
        return {
            id: roadmap.id,
            title: roadmap.title,
            description: roadmap.description,
            createdAt: roadmap.created_at.toISOString(),
            updatedAt: roadmap.updated_at?.toISOString()
        };
    },

    /**
     * Crée une nouvelle roadmap
     */
    async create(data: Omit<RoadmapDTO, 'id' | 'createdAt' | 'updatedAt'>): Promise<RoadmapDTO> {
        const roadmapsCollection = database.get<RoadmapModel>('roadmaps');
        const now = new Date();

        const newRoadmap = await database.write(async () => {
            return await roadmapsCollection.create(roadmap => {
                roadmap.title = data.title;
                roadmap.description = data.description ?? '';
                roadmap.created_at = now;
                roadmap.updated_at = now;
            });
        });

        return {
            id: newRoadmap.id,
            title: newRoadmap.title,
            description: newRoadmap.description,
            createdAt: newRoadmap.created_at.toISOString(),
            updatedAt: newRoadmap.updated_at?.toISOString()
        };
    },

    /**
     * Met à jour une roadmap
     */
    async update(id: string, data: Partial<Omit<RoadmapDTO, 'id' | 'createdAt'>>): Promise<RoadmapDTO> {
        const roadmapsCollection = database.get<RoadmapModel>('roadmaps');
        const roadmap = await roadmapsCollection.find(id);

        const updatedRoadmap = await database.write(async () => {
            return await roadmap.update(r => {
                if (data.title !== undefined) r.title = data.title;
                if (data.description !== undefined) r.description = data.description;
                r.updated_at = new Date();
            });
        });

        return {
            id: updatedRoadmap.id,
            title: updatedRoadmap.title,
            description: updatedRoadmap.description,
            createdAt: updatedRoadmap.created_at.toISOString(),
            updatedAt: updatedRoadmap.updated_at?.toISOString()
        };
    },

    /**
     * Supprime une roadmap
     */
    async delete(id: string): Promise<void> {
        const roadmapsCollection = database.get<RoadmapModel>('roadmaps');
        await database.write(async () => {
            const roadmap = await roadmapsCollection.find(id);
            const steps = await database.get<RoadmapNodeModel>('roadmap_nodes')
                .query(Q.where('roadmap_id', id)).fetch();
            await database.batch(
                ...steps.map(step => step.prepareDestroyPermanently()),
                roadmap.prepareDestroyPermanently()
            );
        });
    },

    /**
     * Supprime toutes les roadmaps
     */
    async clearAll(): Promise<void> {
        const roadmapsCollection = database.get<RoadmapModel>('roadmaps');
        const roadmaps = await roadmapsCollection.query().fetch();

        await database.write(async () => {
            for (const roadmap of roadmaps) {
                await roadmap.destroyPermanently();
            }
        });
    }
};
