import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Button, FlatList, SafeAreaView, Switch } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { openDB } from './db'; // Importa a função criada no Passo 2

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [locations, setLocations] = useState([]);
  const db = openDB(); // Inicializa o banco de dados

  // 1. CARREGAR DADOS INICIAIS (Tema e Lista do SQLite)
  useEffect(() => {
    // Carregar preferência do Dark Mode
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('@darkMode');
        if (savedTheme !== null) {
          setIsDarkMode(JSON.parse(savedTheme));
        }
      } catch (error) {
        console.error("Erro ao carregar o tema", error);
      }
    };

    // Carregar registros salvos no SQLite
    const loadLocationsFromDB = () => {
      try {
        // Busca todas as localizações ordenando pelas mais recentes
        const rows = db.getAllSync("SELECT * FROM localizacoes ORDER BY id DESC");
        setLocations(rows);
      } catch (error) {
        console.error("Erro ao buscar localizações", error);
      }
    };

    loadTheme();
    loadLocationsFromDB();
  }, []);

  // 2. ALTERNAR E PERSISTIR O TEMA (AsyncStorage)
  const toggleTheme = async () => {
    try {
      const newValue = !isDarkMode;
      setIsDarkMode(newValue);
      await AsyncStorage.setItem('@darkMode', JSON.stringify(newValue));
    } catch (error) {
      console.error("Erro ao salvar o tema", error);
    }
  };

  // 3. CAPTURAR LOCALIZAÇÃO E SALVAR (Expo Location + SQLite)
  const handleCaptureLocation = async () => {
    // Solicita as permissões em primeiro plano
    let { status } = await Location.requestForegroundPermissionsAsync();
    
    if (status !== 'granted') {
      alert('Permissão de acesso à localização negada pelo usuário!');
      return;
    }

    try {
      // Captura a posição atual do GPS do aparelho
      let currentPosition = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = currentPosition.coords;
      const timestamp = new Date().toLocaleString('pt-BR');

      // Insere no banco de dados SQLite local
      db.runSync(
        "INSERT INTO localizacoes (latitude, longitude, timestamp) VALUES (?, ?, ?)",
        [latitude, longitude, timestamp]
      );

      // Atualiza a lista exibida na tela buscando os dados atualizados
      const updatedRows = db.getAllSync("SELECT * FROM localizacoes ORDER BY id DESC");
      setLocations(updatedRows);

      alert('Localização capturada e salva com sucesso!');
    } catch (error) {
      console.error("Erro ao capturar ou salvar localização", error);
    }
  };

  // Renderização de cada item da lista
  const renderLocationItem = ({ item }) => (
    <View style={[styles.itemCard, isDarkMode ? styles.itemCardDark : styles.itemCardLight]}>
      <Text style={isDarkMode ? styles.textDark : styles.textLight}>ID: {item.id}</Text>
      <Text style={isDarkMode ? styles.textDark : styles.textLight}>Lat: {item.latitude}</Text>
      <Text style={isDarkMode ? styles.textDark : styles.textLight}>Long: {item.longitude}</Text>
      <Text style={[styles.timestamp, isDarkMode ? styles.textDark : styles.textLight]}>{item.timestamp}</Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, isDarkMode ? styles.bgDark : styles.bgLight]}>
      <View style={styles.header}>
        <Text style={[styles.title, isDarkMode ? styles.textDark : styles.textLight]}>My Location App</Text>
        <View style={styles.switchContainer}>
          <Text style={isDarkMode ? styles.textDark : styles.textLight}>Dark Mode</Text>
          <Switch value={isDarkMode} onValueChange={toggleTheme} />
        </View>
      </View>

      <Button title="Capturar Minha Localização" onPress={handleCaptureLocation} color="#2196F3" />

      <Text style={[styles.subtitle, isDarkMode ? styles.textDark : styles.textLight]}>Histórico de Localizações</Text>
      
      <FlatList
        data={locations}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderLocationItem}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <Text style={[styles.emptyText, isDarkMode ? styles.textDark : styles.textLight]}>Nenhuma localização registrada ainda.</Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 20 },
  bgLight: { backgroundColor: '#F5F5F5' },
  bgDark: { backgroundColor: '#121212' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold' },
  subtitle: { fontSize: 18, fontWeight: 'bold', marginTop: 24, marginBottom: 10 },
  switchContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  textLight: { color: '#000000' },
  textDark: { color: '#FFFFFF' },
  listContainer: { paddingBottom: 20 },
  itemCard: { padding: 12, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#CCCCCC' },
  itemCardLight: { backgroundColor: '#FFFFFF' },
  itemCardDark: { backgroundColor: '#1E1E1E' },
  timestamp: { fontSize: 12, marginTop: 4, fontStyle: 'italic', opacity: 0.7 },
  emptyText: { textAlign: 'center', marginTop: 20, fontStyle: 'italic' }
});