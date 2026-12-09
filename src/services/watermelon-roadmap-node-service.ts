import { database } from '../database/index';
import RoadmapNodeModel from '../models/RoadmapNodeModel';
import { RoadmapNodeDTO } from '../types/model/roadmap';
import { Q } from '@nozbe/watermelondb';

export const WatermelonRoadmapNodeService = {
    /**
     * Récupère tous les noeuds d'une roadmap
     */
    async getByRoadmapId(roadmapId: string): Promise<RoadmapNodeDTO[]> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const nodes = await nodesCollection
            .query(Q.where('roadmap_id', Q.eq(roadmapId)))
            .fetch();

        return nodes
            .sort((a, b) => a.order - b.order)
            .map(node => ({
                id: node.id,
                roadmapId: node.roadmap_id,
                title: node.title,
                description: node.description,
                order: node.order,
                status: node.status as 'locked' | 'unlocked' | 'completed',
                createdAt: node.created_at.toISOString(),
                updatedAt: node.updated_at?.toISOString()
            }));
    },

    /**
     * Récupère un noeud par son ID
     */
    async getById(id: string): Promise<RoadmapNodeDTO | null> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        try {
            const node = await nodesCollection.find(id);
            return {
                id: node.id,
                roadmapId: node.roadmap_id,
                title: node.title,
                description: node.description,
                order: node.order,
                status: node.status as 'locked' | 'unlocked' | 'completed',
                createdAt: node.created_at.toISOString(),
                updatedAt: node.updated_at?.toISOString()
            };
        } catch (error) {
            return null;
        }
    },

    /**
     * Crée un nouveau noeud de roadmap
     */
    async create(data: Omit<RoadmapNodeDTO, 'id' | 'createdAt' | 'updatedAt'>): Promise<RoadmapNodeDTO> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const now = new Date();

        const newNode = await database.write(async () => {
            return await nodesCollection.create(node => {
                node.roadmap_id = data.roadmapId;
                node.title = data.title;
                node.description = data.description || null;
                node.order = data.order;
                node.status = data.status;
                node.created_at = now;
                node.updated_at = now;
            });
        });

        return {
            id: newNode.id,
            roadmapId: newNode.roadmap_id,
            title: newNode.title,
            description: newNode.description,
            order: newNode.order,
            status: newNode.status as 'locked' | 'unlocked' | 'completed',
            createdAt: newNode.created_at.toISOString(),
            updatedAt: newNode.updated_at?.toISOString()
        };
    },

    /**
     * Crée plusieurs noeuds en une seule transaction
     */
    async createBatch(nodes: Omit<RoadmapNodeDTO, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<RoadmapNodeDTO[]> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const now = new Date();

        const createdNodes = await database.write(async () => {
            return await Promise.all(
                nodes.map(nodeData =>
                    nodesCollection.create(node => {
                        node.roadmap_id = nodeData.roadmapId;
                        node.title = nodeData.title;
                        node.description = nodeData.description || null;
                        node.order = nodeData.order;
                        node.status = nodeData.status;
                        node.created_at = now;
                        node.updated_at = now;
                    })
                )
            );
        });

        return createdNodes.map(node => ({
            id: node.id,
            roadmapId: node.roadmap_id,
            title: node.title,
            description: node.description,
            order: node.order,
            status: node.status as 'locked' | 'unlocked' | 'completed',
            createdAt: node.created_at.toISOString(),
            updatedAt: node.updated_at?.toISOString()
        }));
    },

    /**
     * Met à jour un noeud
     */
    async update(id: string, data: Partial<Omit<RoadmapNodeDTO, 'id' | 'roadmapId' | 'createdAt'>>): Promise<RoadmapNodeDTO> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const node = await nodesCollection.find(id);

        const updatedNode = await database.write(async () => {
            return await node.update(n => {
                if (data.title !== undefined) n.title = data.title;
                if (data.description !== undefined) n.description = data.description;
                if (data.order !== undefined) n.order = data.order;
                if (data.status !== undefined) n.status = data.status;
                n.updated_at = new Date();
            });
        });

        return {
            id: updatedNode.id,
            roadmapId: updatedNode.roadmap_id,
            title: updatedNode.title,
            description: updatedNode.description,
            order: updatedNode.order,
            status: updatedNode.status as 'locked' | 'unlocked' | 'completed',
            createdAt: updatedNode.created_at.toISOString(),
            updatedAt: updatedNode.updated_at?.toISOString()
        };
    },

    /**
     * Supprime un noeud
     */
    async delete(id: string): Promise<void> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const node = await nodesCollection.find(id);

        await database.write(async () => {
            await node.destroyPermanently();
        });
    },

    /**
     * Supprime tous les noeuds d'une roadmap
     */
    async deleteByRoadmapId(roadmapId: string): Promise<void> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const nodes = await nodesCollection
            .query(Q.where('roadmap_id', Q.eq(roadmapId)))
            .fetch();

        await database.write(async () => {
            for (const node of nodes) {
                await node.destroyPermanently();
            }
        });
    },

    /**
     * Supprime tous les noeuds
     */
    async clearAll(): Promise<void> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const nodes = await nodesCollection.query().fetch();

        await database.write(async () => {
            for (const node of nodes) {
                await node.destroyPermanently();
            }
        });
    },
    /**
     * Handle toogle node status (locked/unlocked/completed)
     */

    async toggleStatus(node: RoadmapNodeDTO): Promise<RoadmapNodeDTO> {
        let newStatus: 'locked' | 'unlocked' | 'completed' = 'locked';
        console.log("ICIIII");

        if (node.status === 'locked') {
            newStatus = 'unlocked';
        } else if (node.status === 'unlocked') {
            newStatus = 'completed';
        } else if (node.status === 'completed') {
            newStatus = 'locked';
        }

        //TODO: ajouter une logique pour vérifier que les noeuds précédents sont complétés avant de débloquer le suivant

        const updatedNode = await WatermelonRoadmapNodeService.update(node.id, { status: newStatus });
        return updatedNode;
    }
};
