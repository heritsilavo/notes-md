import {StyleSheet} from 'react-native';
import {ThemeColor} from '../../constants/colors';

export const ink = ThemeColor.primary;
export const gold = ThemeColor.secondary;
export const green = '#08775F';
export const ui = StyleSheet.create({
  page: {flex: 1, backgroundColor: '#F4F6FA'},
  body: {padding: 20, paddingBottom: 42},
  row: {flexDirection: 'row', alignItems: 'center', gap: 12},
  header: {paddingHorizontal: 20, paddingVertical: 10, backgroundColor: ink},
  appHeaderRow: {flexDirection: 'row', alignItems: 'center', gap: 12},
  back: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    paddingVertical: 12,
  },
  hero: {
    backgroundColor: ink,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  title: {fontSize: 29, fontWeight: '800', letterSpacing: -0.8, color: 'white'},
  sub: {fontSize: 15, lineHeight: 22, color: '#C6D6E5', marginTop: 6},
  label: {
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 1.4,
    color: '#536981',
  },
  text: {fontSize: 15, lineHeight: 22, color: '#50647A'},
  heading: {color: ink, fontSize: 19, fontWeight: '700'},
  card: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#DCE4EE',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  track: {
    height: 7,
    borderRadius: 5,
    backgroundColor: '#E5EBF1',
    overflow: 'hidden',
  },
  cta: {
    backgroundColor: gold,
    borderRadius: 16,
    alignItems: 'center',
    padding: 16,
  },
  action: {color: ink, fontSize: 16, fontWeight: '700'},
  input: {
    color: ink,
    fontSize: 17,
    backgroundColor: 'white',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CFDAE6',
    marginTop: 8,
    marginBottom: 22,
    padding: 15,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: 'white',
  },
});
