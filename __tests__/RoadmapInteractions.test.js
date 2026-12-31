const React = require('react');
const {create, act} = require('react-test-renderer');
const {Alert} = require('react-native');
const {
  WatermelonRoadmapService: roads,
} = require('../src/services/watermelon-roadmap-service');
const {
  WatermelonRoadmapNodeService: steps,
} = require('../src/services/watermelon-roadmap-node-service');
const Detail =
  require('../src/modules/roadmaps/screens/RoadmapDetailScreen/RoadmapDetailScreen').default;
const Form =
  require('../src/modules/roadmaps/screens/RoadmapCreateScreen/RoadmapCreateScreen').default;
const List =
  require('../src/modules/roadmaps/screens/RoadmapListScreen/RoadmapListScreen').default;

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
jest.mock('react-native', () => ({
  Alert: {alert: jest.fn()},
  StyleSheet: {create: s => s},
  Image: 'Image',
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'Touch',
  TextInput: 'Input',
  SafeAreaView: 'Safe',
  ScrollView: 'Scroll',
  Modal: ({visible, children}) => (visible ? children : null),
  useWindowDimensions: () => ({width: 400, height: 800}),
}));
jest.mock('react-native-safe-area-context', () => ({SafeAreaView: 'Safe'}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
jest.mock('react-native-paper', () => ({
  Menu: Object.assign(({children}) => children, {Item: 'MenuItem'}),
  Dialog: Object.assign(({visible, children}) => (visible ? children : null), {
    Title: 'Title',
    Content: 'Content',
    Actions: 'Actions',
  }),
  Portal: 'Portal',
  Button: 'Button',
  TextInput: 'Input',
}));
jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => true,
  StackActions: {replace: jest.fn()},
}));
jest.mock('../src/components/Loading/Loading', () => 'Loading');
jest.mock('../src/modules/roadmaps/screens/RoadmapListScreen/RoadmapListItem', () => 'Row');
jest.mock(
  '../src/modules/roadmaps/screens/RoadmapDetailScreen/RoadmapNodeItem',
  () => 'Step',
);
jest.mock('../src/services/watermelon-roadmap-service', () => ({
  WatermelonRoadmapService: {
    getById: jest.fn(),
    getAll: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    create: jest.fn(),
  },
}));
jest.mock('../src/services/watermelon-roadmap-node-service', () => ({
  WatermelonRoadmapNodeService: {
    getByRoadmapId: jest.fn(),
    create: jest.fn(),
    toggleStatus: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

const navigation = {
  goBack: jest.fn(),
  navigate: jest.fn(),
  isFocused: () => true,
  dispatch: jest.fn(),
};
let tree;
async function render(Screen, params = {roadmapId: 'a'}) {
  await act(async () => {
    tree = create(React.createElement(Screen, {navigation, route: {params}}));
  });
}
const all = type => tree.root.findAllByType(type);
const last = type => all(type).slice(-1)[0].props;
async function twice(handler) {
  await act(async () => {
    await Promise.all([handler(), handler()]);
  });
}
beforeEach(() => {
  jest.clearAllMocks();
  roads.getById.mockResolvedValue({id: 'a', title: 'A'});
  steps.getByRoadmapId.mockResolvedValue([]);
});
afterEach(() =>
  act(() => {
    tree.unmount();
  }),
);

test('création unique malgré deux appuis', async () => {
  roads.create.mockResolvedValue({id: 'a'});
  await render(Form);
  act(() => all('Input')[0].props.onChangeText('A'));
  await twice(last('Touch').onPress);
  expect(roads.create).toHaveBeenCalledTimes(1);
  expect(navigation.dispatch).toHaveBeenCalledTimes(1);
});

test('échec, saisie conservée, nouvel essai et progression sans relecture', async () => {
  await render(Detail);
  act(() => last('Touch').onPress());
  act(() => all('Input')[0].props.onChangeText('Étape'));
  steps.create.mockRejectedValueOnce(new Error());
  await twice(last('Touch').onPress);
  expect(steps.create).toHaveBeenCalledTimes(1);
  expect(Alert.alert).toHaveBeenCalledTimes(1);
  expect(all('Input')[0].props.value).toBe('Étape');
  steps.create.mockResolvedValue({id: 'n', status: 'locked'});
  await twice(last('Touch').onPress);
  expect(steps.create).toHaveBeenCalledTimes(2);
  steps.toggleStatus.mockResolvedValue({id: 'n', status: 'completed'});
  await twice(last('Step').onPress);
  expect(steps.toggleStatus).toHaveBeenCalledTimes(1);
  expect(last('Step').node.status).toBe('completed');
  expect(steps.getByRoadmapId).toHaveBeenCalledTimes(1);
});

test('erreur de lecture puis roadmap absente', async () => {
  roads.getById.mockRejectedValueOnce(new Error()).mockResolvedValueOnce(null);
  await render(Detail);
  expect(last('Text').children).toContain('Impossible');
  await act(async () => {
    all('Button')[0].props.onPress();
  });
  expect(last('Text').children).toContain('introuvable');
  expect(steps.getByRoadmapId).not.toHaveBeenCalled();
});

test('liste en erreur puis réessai avec progression', async () => {
  roads.getAll
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce([{id: 'a'}]);
  steps.getByRoadmapId.mockResolvedValue([
    {status: 'completed'},
    {status: 'locked'},
  ]);
  await render(List);
  expect(roads.getAll).toHaveBeenCalledTimes(1);
  const retryButton = all('Touch').find(button =>
    button
      .findAllByType('Text')
      .some(label => label.props.children === 'Réessayer'),
  );
  await act(async () => retryButton.props.onPress());
  expect(last('Row').progress).toBe(50);
});

test('modifier conserve la roadmap et permet de vider la description', async () => {
  await render(Form, {edit: {id: 'a', title: 'Test', description: 'Ancienne'}});
  expect(all('Input')[0].props.value).toBe('Test');
  act(() => last('Input').onChangeText(''));
  await twice(last('Touch').onPress);
  expect(roads.update).toHaveBeenCalledWith('a', {
    title: 'Test',
    description: '',
  });
  expect(roads.create).not.toHaveBeenCalled();
  expect(navigation.goBack).toHaveBeenCalledTimes(1);
});
test('suppression uniquement après confirmation et conservation en cas d’échec', async () => {
  roads.getAll.mockResolvedValue([{id: 'a', title: 'A'}]);
  await render(List);
  act(() => last('Row').onDelete());
  expect(roads.delete).not.toHaveBeenCalled();
  const confirm = last('Touch').onPress;
  roads.delete.mockRejectedValueOnce(new Error());
  await twice(confirm);
  expect(all('Row')).toHaveLength(1);
  await twice(confirm);
  expect(all('Row')).toHaveLength(0);
  expect(roads.delete).toHaveBeenCalledTimes(2);
});
test('parcours linéaire, bifurcation, jonction et cycle', () => {
  const {
    routeLevels,
  } = require('../src/modules/roadmaps/screens/RoadmapDetailScreen/routeLevels');
  const nodes = ['a', 'b', 'c', 'd'].map(id => ({id}));
  const parents = new Map([
    ['a', []],
    ['b', ['a']],
    ['c', ['a']],
    ['d', ['b', 'c']],
  ]);
  expect(routeLevels(nodes, parents)).toEqual([
    [nodes[0]],
    [nodes[1], nodes[2]],
    [nodes[3]],
  ]);
  parents.set('a', ['d']);
  expect(routeLevels(nodes, parents)).toEqual(nodes.map(n => [n]));
});

test('modification des prérequis et suppression confirmée d’une étape', async () => {
  const first = {id: 'one', title: 'Départ', status: 'completed', dependencies: []};
  const second = {id: 'two', title: 'Suite', status: 'locked', dependencies: ['one']};
  steps.getByRoadmapId.mockResolvedValue([first, second]);
  steps.update.mockResolvedValue({...second, title: 'Nouvelle suite', dependencies: []});
  await render(Detail);
  act(() => all('Step')[1].props.onEdit());
  act(() => all('Input')[0].props.onChangeText('Nouvelle suite'));
  await act(async () => last('Touch').onPress());
  expect(steps.update).toHaveBeenCalledWith('two', expect.objectContaining({
    title: 'Nouvelle suite', dependencies: ['one'],
  }));
  act(() => all('Step')[1].props.onDelete());
  expect(steps.delete).not.toHaveBeenCalled();
  await act(async () => last('Touch').onPress());
  expect(steps.delete).toHaveBeenCalledWith('two');
  expect(all('Step')).toHaveLength(1);
});
