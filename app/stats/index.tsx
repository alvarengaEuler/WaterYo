import Icon from '@expo/vector-icons/MaterialCommunityIcons'
import React from 'react'
import { Alert, Dimensions, FlatList, StyleSheet, Text, TouchableOpacity } from 'react-native'
import ScreenWrapper from '../_components/screen-wrapper'

type IconName = React.ComponentProps<typeof Icon>['name']

const icons: { id: string; name: IconName; label: string }[] = [
  { id: '1', name: 'account', label: 'Perfil' },
  { id: '2', name: 'email', label: 'Email' },
  { id: '3', name: 'calendar', label: 'Agenda' },
  { id: '4', name: 'timer', label: 'Config' },
  { id: '5', name: 'camera', label: 'Câmera' },
  { id: '6', name: 'chat', label: 'Chat' },
]

const numColumns = 3
const itemWidth = Dimensions.get('window').width / numColumns - 32

const IconMenuScreen = () => {
  const handlePress = (label: string) => {
    Alert.alert('Ícone Clicado', `Você clicou em: ${label}`)
  }

  const renderItem = ({ item }: { item: (typeof icons)[0] }) => (
    <TouchableOpacity
      style={[styles.iconItem, { width: itemWidth }]}
      onPress={() => handlePress(item.label)}
    >
      <Icon name={item.name} size={40} color="#3B82F6" />
      <Text style={styles.label}>{item.label}</Text>
    </TouchableOpacity>
  )

  return (
    <ScreenWrapper>
      <Text style={styles.title}>Menu</Text>

      <FlatList
        data={icons}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        numColumns={numColumns}
        contentContainerStyle={styles.grid}
      />
    </ScreenWrapper>
  )
}

export const options = {
  gestureDirection: 'horizontal-inverted',
  cardStyleInterpolator: require('@react-navigation/stack').CardStyleInterpolators.forHorizontalIOS,
}

const styles = StyleSheet.create({
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  grid: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconItem: {
    alignItems: 'center',
    margin: 10,
    padding: 16,
    backgroundColor: '#F0F4F8',
    borderRadius: 12,
  },
  label: {
    marginTop: 8,
    fontSize: 14,
    color: '#333',
  },
})

export default IconMenuScreen
