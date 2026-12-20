import {RoadmapNodeDTO} from '../../../../types/model/roadmap';

// Sans graphe explicite, conserver l'ordre historique, une étape par niveau.
// Un graphe complet peut regrouper plusieurs étapes indépendantes au même niveau.
export function routeLevels(
  nodes: RoadmapNodeDTO[],
  parents?: ReadonlyMap<string, readonly string[]>,
) {
  const linear = () => nodes.map(node => [node]);
  if (!parents) return linear();
  const levels: RoadmapNodeDTO[][] = [];
  const seen = new Set<string>();
  let remaining = nodes;
  while (remaining.length) {
    const ready = remaining.filter(n =>
      parents.get(n.id)?.every(id => seen.has(id)),
    );
    if (!ready.length) return linear();
    levels.push(ready);
    ready.forEach(n => seen.add(n.id));
    remaining = remaining.filter(n => !seen.has(n.id));
  }
  return levels;
}
