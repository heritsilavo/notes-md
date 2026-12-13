import { database } from '../database/index';
import RoadmapNodeModel from '../models/RoadmapNodeModel';
import { RoadmapNodeDTO } from '../types/model/roadmap';
import { Q } from '@nozbe/watermelondb';

function toDTO(node: RoadmapNodeModel): RoadmapNodeDTO {
    return {
        id: node.id, roadmapId: node.roadmap_id, title: node.title,
        description: node.description, order: node.order,
        status: node.status, dependencies: node.dependencies,
        createdAt: node.created_at.toISOString(),
        updatedAt: node.updated_at?.toISOString()
    };
}

function validateDependencies(id: string | null, dependencies: string[], nodes: RoadmapNodeModel[]) {
    const ids = new Set(nodes.map(node => node.id));
    if (new Set(dependencies).size !== dependencies.length ||
        dependencies.some(parent => !ids.has(parent) || parent === id)) {
        throw new Error('Prérequis invalides pour cette roadmap.');
    }
    const ordered = [...nodes].sort((a, b) => a.order - b.order);
    const parents = new Map(ordered.map((node, index) => [
        node.id,
        node.id === id ? dependencies : node.dependencies ?? (index > 0 ? [ordered[index - 1].id] : [])
    ]));
    const visiting = new Set<string>();
    const visited = new Set<string>();
    const visit = (current: string): boolean => {
        if (visiting.has(current)) return false;
        if (visited.has(current)) return true;
        visiting.add(current);
        for (const parent of parents.get(current) ?? []) {
            if (!visit(parent)) return false;
        }
        visiting.delete(current);
        visited.add(current);
        return true;
    };
    if (nodes.some(node => !visit(node.id))) throw new Error('Les prérequis forment un cycle.');
}

export const WatermelonRoadmapNodeService = {
    /**
     * Récupère tous les noeuds d'une roadmap
     */
    async getByRoadmapId(roadmapId: string): Promise<RoadmapNodeDTO[]> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const nodes = await nodesCollection
            .query(Q.where('roadmap_id', Q.eq(roadmapId)))
            .fetch();

        return nodes.sort((a, b) => a.order - b.order).map(toDTO);
    },

    /**
     * Récupère un noeud par son ID
     */
    async getById(id: string): Promise<RoadmapNodeDTO | null> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        try {
            const node = await nodesCollection.find(id);
            return toDTO(node);
        } catch (error) {
            return null;
        }
    },

    /**
     * Crée un nouveau noeud de roadmap
     */
    async create(data: Omit<RoadmapNodeDTO, 'id' | 'order' | 'createdAt' | 'updatedAt'>): Promise<RoadmapNodeDTO> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const now = new Date();

        const newNode = await database.write(async () => {
            const [last] = await nodesCollection.query(
                Q.where('roadmap_id', data.roadmapId),
                Q.sortBy('order', Q.desc),
                Q.take(1)
            ).fetch();
            const existing = await nodesCollection.query(Q.where('roadmap_id', data.roadmapId)).fetch();
            const dependencies = data.dependencies ?? (last ? [last.id] : []);
            validateDependencies(null, dependencies, existing);
            return await nodesCollection.create(node => {
                node.roadmap_id = data.roadmapId;
                node.title = data.title;
                node.description = data.description || null;
                node.order = last ? last.order + 1 : 0;
                node.status = data.status;
                node.dependencies = dependencies;
                node.created_at = now;
                node.updated_at = now;
            });
        });

        return toDTO(newNode);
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
                        node.dependencies = nodeData.dependencies ?? null;
                        node.created_at = now;
                        node.updated_at = now;
                    })
                )
            );
        });

        return createdNodes.map(toDTO);
    },

    /**
     * Met à jour un noeud
     */
    async update(id: string, data: Partial<Omit<RoadmapNodeDTO, 'id' | 'roadmapId' | 'createdAt'>>): Promise<RoadmapNodeDTO> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        const updatedNode = await database.write(async () => {
            const node = await nodesCollection.find(id);
            if (data.dependencies !== undefined) {
                const siblings = await nodesCollection.query(Q.where('roadmap_id', node.roadmap_id)).fetch();
                validateDependencies(id, data.dependencies ?? [], siblings);
            }
            return await node.update(n => {
                if (data.title !== undefined) n.title = data.title;
                if (data.description !== undefined) n.description = data.description;
                if (data.order !== undefined) n.order = data.order;
                if (data.status !== undefined) n.status = data.status;
                if (data.dependencies !== undefined) n.dependencies = data.dependencies;
                n.updated_at = new Date();
            });
        });

        return toDTO(updatedNode);
    },

    /**
     * Supprime un noeud
     */
    async delete(id: string): Promise<void> {
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        await database.write(async () => {
            const node = await nodesCollection.find(id);
            const siblings = await nodesCollection.query(Q.where('roadmap_id', node.roadmap_id)).fetch();
            await database.batch(
                ...siblings.filter(sibling => sibling.id !== id && sibling.dependencies?.includes(id))
                    .map(sibling => sibling.prepareUpdate(record => {
                        record.dependencies = sibling.dependencies!.filter(parent => parent !== id);
                        record.updated_at = new Date();
                    })),
                node.prepareDestroyPermanently()
            );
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
        const nodesCollection = database.get<RoadmapNodeModel>('roadmap_nodes');
        return database.write(async () => {
            const record = await nodesCollection.find(node.id);
            const newStatus = record.status === 'locked' ? 'unlocked'
                : record.status === 'unlocked' ? 'completed' : 'locked';
            const siblings = await nodesCollection.query(Q.where('roadmap_id', record.roadmap_id)).fetch();
            const sorted = siblings.sort((a, b) => a.order - b.order);
            const position = sorted.findIndex(item => item.id === record.id);
            const dependencies = record.dependencies ?? (position > 0 ? [sorted[position - 1].id] : []);
            if (record.status === 'locked' && dependencies.some(parent =>
                siblings.find(item => item.id === parent)?.status !== 'completed')) {
                throw new Error('Terminez les prérequis avant de commencer cette étape.');
            }
            await record.update(item => {
                item.status = newStatus;
                item.updated_at = new Date();
            });
            return toDTO(record);
        });
    }
};
