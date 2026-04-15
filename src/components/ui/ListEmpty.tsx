import { StyleSheet } from 'react-native';

import { Text, View } from '@/components/Themed';

type Props = {
  title: string;
  subtitle?: string;
};

export function ListEmpty(props: Props) {
  return (
    <View style={styles.box}>
      <Text style={styles.title}>{props.title}</Text>
      {props.subtitle ? <Text style={styles.sub}>{props.subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { paddingVertical: 32, paddingHorizontal: 16, alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '600', textAlign: 'center' },
  sub: { marginTop: 8, fontSize: 15, opacity: 0.75, textAlign: 'center' },
});
