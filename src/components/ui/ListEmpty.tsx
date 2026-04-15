import { StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';
import { useAppTheme } from '@/src/theme';

type Props = {
  title: string;
  subtitle?: string;
};

export function ListEmpty(props: Props) {
  const t = useAppTheme();
  return (
    <View style={[styles.box, { paddingVertical: t.space6, paddingHorizontal: t.space4 }]}>
      <Text style={[styles.title, { color: t.text }]}>{props.title}</Text>
      {props.subtitle ? (
        <Text style={[styles.sub, { color: t.textMuted }]}>{props.subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  sub: { marginTop: 8, fontSize: 15, textAlign: 'center' },
});
