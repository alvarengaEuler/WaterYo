import "@/global.css";
// import { Text, View } from "react-native";
import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

// Tipo para as bebidas
type Bebida = {
  nome: string;
  cor: string;
};

// Lista de bebidas
const bebidas: Bebida[] = [
  { nome: 'Café', cor: '#2cb7ff' },
  { nome: 'Milkshake', cor: '#28c1ff' },
  { nome: 'Suco', cor: '#027fff' },
  { nome: 'Chá', cor: '#f8f8f8' },
];

// Tipo para o estado de consumo
type Consumo = {
  [key: string]: number;
};

export default function App() {
  const [consumo, setConsumo] = useState<Consumo>({
    Café: 0,
    Milkshake: 0,
    Suco: 0,
    Chá: 0,
  });

  const adicionarConsumo = (bebidaNome: string) => {
    setConsumo((prev) => ({
      ...prev,
      [bebidaNome]: (prev[bebidaNome] || 0) + 200,
    }));
  };

  const maiorValor = Math.max(...Object.values(consumo), 1); // Evita divisão por 0

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.titulo}>Consumo de Bebidas (ml)</Text>

      <View style={styles.graficoContainer}>
        {bebidas.map((bebida) => {
          const valor = consumo[bebida.nome] || 0;
          const altura = (valor / maiorValor) * 150;
          const textoCor = bebida.cor === '#f8f8f8' ? '#333' : '#fff';

          return (
            <View key={bebida.nome} style={styles.barraContainer}>
              <View
                style={[
                  styles.barra,
                  { height: altura, backgroundColor: bebida.cor },
                ]}
              />
              <Text style={styles.barraLabel}>{bebida.nome}</Text>
              <Text style={[styles.barraValor, { color: textoCor }]}>
                {valor}ml
              </Text>
            </View>
          );
        })}
      </View>

      <Text style={styles.subtitulo}>Adicionar 200ml:</Text>

      <View style={styles.grid}>
        {bebidas.map((bebida) => (
          <TouchableOpacity
            key={bebida.nome}
            style={[styles.botao, { backgroundColor: bebida.cor }]}
            onPress={() => adicionarConsumo(bebida.nome)}
          >
            <Text
              style={[
                styles.botaoTexto,
                { color: bebida.cor === '#f8f8f8' ? '#333' : '#fff' },
              ]}
            >
              {bebida.nome}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 50,
    paddingHorizontal: 20,
    backgroundColor: '#f8f8f8',
    flex: 1,
  },
  titulo: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 30,
  },
  subtitulo: {
    fontSize: 18,
    marginTop: 30,
    marginBottom: 10,
    textAlign: 'center',
  },
  graficoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 200,
    marginBottom: 10,
  },
  barraContainer: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barra: {
    width: 40,
    borderRadius: 6,
    marginBottom: 6,
  },
  barraLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  barraValor: {
    fontSize: 12,
    marginTop: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  botao: {
    width: '48%',
    padding: 16,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: 'center',
  },
  botaoTexto: {
    fontWeight: 'bold',
    fontSize: 16,
  },
});
