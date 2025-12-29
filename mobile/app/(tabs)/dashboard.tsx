import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';

export default function DashboardScreen() {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Olá! 👋</Text>
        <Text style={styles.subtitle}>Bem-vindo ao RendeAí</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Valor Total</Text>
        <Text style={styles.cardValue}>R$ 0,00</Text>
        <Text style={styles.cardSubtext}>0% de retorno</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Total Investido</Text>
        <Text style={styles.cardValue}>R$ 0,00</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Dividendos Totais</Text>
        <Text style={styles.cardValue}>R$ 0,00</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  cardValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#111827',
  },
  cardSubtext: {
    fontSize: 12,
    color: '#22c55e',
    marginTop: 4,
  },
});
