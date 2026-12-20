import {EnumRouteNames} from '../../types/enum-route-names';
import {AppModuleDefinition} from '../../app/modules/AppModuleRegistry';
import RoadmapListScreen from './screens/RoadmapListScreen/RoadmapListScreen';
import RoadmapCreateScreen from './screens/RoadmapCreateScreen/RoadmapCreateScreen';
import RoadmapDetailScreen from './screens/RoadmapDetailScreen/RoadmapDetailScreen';

const roadmapsModule: AppModuleDefinition = {
  id: 'roadmaps',
  label: 'Roadmaps',
  icon: 'map-outline',
  entryRoute: EnumRouteNames.ROADMAP_LIST,
  screens: [
    {name: EnumRouteNames.ROADMAP_LIST, component: RoadmapListScreen},
    {name: EnumRouteNames.ROADMAP_CREATE, component: RoadmapCreateScreen},
    {name: EnumRouteNames.ROADMAP_DETAIL, component: RoadmapDetailScreen},
  ],
};

export default roadmapsModule;
