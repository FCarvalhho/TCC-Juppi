import { StyleSheet } from 'react-native';

export const workspaceStyles = StyleSheet.create({
  page: { flex: 1 }, content: { paddingHorizontal: 20, paddingBottom: 28, gap: 18, flexGrow: 1 },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 1.2, marginTop: 10 },
  title: { fontSize: 28, fontWeight: '900', lineHeight: 35 },
  subtitle: { fontSize: 14, lineHeight: 22, marginTop: 6 },
  context: { borderWidth: 1, borderRadius: 12, padding: 12 }, contextText: { fontSize: 12, lineHeight: 19 },
  sectionTitle: { fontSize: 19, fontWeight: '800' }, card: { borderWidth: 1, borderRadius: 19, padding: 18, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  grow: { flex: 1 }, name: { fontSize: 17, fontWeight: '800' }, body: { fontSize: 14, lineHeight: 22 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, metric: { flexGrow: 1, flexBasis: '45%', minWidth: 130, borderWidth: 1, borderRadius: 18, padding: 16, gap: 8 },
  metricLabel: { fontSize: 14, lineHeight: 20 }, metricValue: { fontSize: 25, fontWeight: '900' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 3 }, linkText: { fontSize: 14, fontWeight: '800' },
  empty: { paddingVertical: 24, gap: 12 }, emptyTitle: { fontSize: 19, fontWeight: '800' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, chip: { minHeight: 44, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, justifyContent: 'center' }, chipText: { fontSize: 14, fontWeight: '700' },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 15 },
  state: { alignItems: 'center', gap: 14, paddingVertical: 30 },
  photo: { width: '100%', height: 170, borderRadius: 13 },
  badge: { borderWidth: 1, borderRadius: 9, paddingVertical: 5, paddingHorizontal: 9 }, badgeText: { fontSize: 13, fontWeight: '700' },
  avatar: { width: 64, height: 64, borderWidth: 1, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: 24 }, modal: { borderWidth: 1, borderRadius: 22, padding: 22, gap: 17, width: '100%', maxWidth: 500, alignSelf: 'center' },
});
