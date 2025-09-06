import '@/global.css'
// import { Text, View } from "react-native";
import MaskedView from '@react-native-masked-view/masked-view'
import { useRouter } from 'expo-router'
import React, { JSX, useEffect, useMemo, useState } from 'react'
import { Alert, Image, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native'
import Reanimated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Path, Rect } from 'react-native-svg'

/**
 * Drink Water – PNG mask + MULTI-BEBIDAS em faixas com onda animada no topo
 * -------------------------------------------------------------------------
 * • A silhueta é uma PNG com fundo transparente usada como máscara (MaskedView).
 * • O conteúdo é composto por "faixas" de bebidas (água, café, suco...), cada uma com cor.
 * • As faixas são empilhadas de baixo para cima. A faixa do TOPO tem uma onda animada.
 * • Botões adicionam +200 ml à bebida escolhida (até a meta GOAL). Reset limpa tudo.
 */

// ===== Config =====
const GOAL = 2500 // meta diária (ml)
const STEP = 200 // quanto cada clique adiciona (ml)
const BOX = { w: 320, h: 320 } // tamanho do conteúdo mascarado
const INITIAL_OFFSET = 14 // px: deixa a onda visível no início, mesmo com 0 ml

// Onda (topo da faixa superior)
const WAVELENGTH = 80
const AMPLITUDE = 2
const SPEED_MS = 1400
const SAMPLES = 36

// Caminhos das imagens (AJUSTE para o seu projeto)
const MASK_IMAGE = require('../assets/images/goku.png') // PNG TRANSPARENTE (silhueta)
const REAL_IMAGE = require('../assets/images/goku.png') // imagem “real” a exibir no toque

// Reanimated wrapper
const AnimatedPath = Reanimated.createAnimatedComponent(Path)

// Tipos
type DrinkKey = 'agua' | 'cafe' | 'suco'
interface DrinkDef {
  key: DrinkKey
  label: string
  color: string
}
interface DrinkState {
  key: DrinkKey
  ml: number
}

const DRINKS: DrinkDef[] = [
  { key: 'agua', label: 'Água', color: '#00C2D8' },
  { key: 'cafe', label: 'Café', color: '#6B4E3D' },
  { key: 'suco', label: 'Suco', color: '#FF9B31' },
]

export default function App(): JSX.Element {
  // Estado por bebida
  const [levels, setLevels] = useState<Record<DrinkKey, number>>({ agua: 0, cafe: 0, suco: 0 })
  const [selected, setSelected] = useState<DrinkKey>('agua')
  const [showReal, setShowReal] = useState<boolean>(false)

  const router = useRouter()

  // Totais e proporções
  const totalMl = levels.agua + levels.cafe + levels.suco
  const totalPct = Math.min(totalMl / GOAL, 1)

  // Shared values para animação da onda
  const phase = useSharedValue(0)
  const topY = useSharedValue(BOX.h - INITIAL_OFFSET) // y do topo do líquido
  const bottomYTopBand = useSharedValue(BOX.h) // y do fundo da FAIXA do topo

  // Atualiza top e bottom da faixa superior sempre que os níveis mudarem
  useEffect(() => {
    // Alturas por bebida (em px, proporcionais ao GOAL)
    const hAgua = BOX.h * (levels.agua / GOAL)
    const hCafe = BOX.h * (levels.cafe / GOAL)
    const hSuco = BOX.h * (levels.suco / GOAL)

    // Empilhamento (ordem de baixo->cima)
    const order: DrinkKey[] = ['agua', 'cafe', 'suco']
    const heights: Record<DrinkKey, number> = { agua: hAgua, cafe: hCafe, suco: hSuco }

    // Descobre quem é o topo (última com altura > 0). Se nenhuma, usa a selecionada como topo "virtual"
    let topKey: DrinkKey | null = null
    for (let i = order.length - 1; i >= 0; i--) {
      if (heights[order[i]] > 0) {
        topKey = order[i]
        break
      }
    }
    if (!topKey) topKey = selected

    // Soma alturas das inferiores ao topo
    let below = 0
    for (const k of order) {
      if (k === topKey) break
      below += heights[k]
    }

    // Nível absoluto do topo do líquido (com offset mínimo para visual da onda)
    const hFilled = BOX.h * totalPct
    const yTop = Math.min(BOX.h - INITIAL_OFFSET, BOX.h - hFilled)

    topY.value = yTop
    bottomYTopBand.value = BOX.h - below
  }, [levels, totalPct, selected])

  // Loop da onda (movimento horizontal contínuo)
  useEffect(() => {
    phase.value = 0
    phase.value = withRepeat(
      withTiming(2 * Math.PI, { duration: SPEED_MS, easing: Easing.linear }),
      -1
    )
  }, [])

  // Path da faixa superior com onda no topo e base reta em bottomYTopBand
  const waveProps = useAnimatedProps(() => {
    const yTop = topY.value
    const yBottom = bottomYTopBand.value
    const k = (2 * Math.PI) / WAVELENGTH

    let d = `M 0 ${yTop}`
    const step = BOX.w / (SAMPLES - 1)
    for (let i = 0; i < SAMPLES; i++) {
      const x = i * step
      const y = yTop + Math.sin(k * x + phase.value) * AMPLITUDE
      d += ` L ${x} ${y}`
    }
    // Desce até a base da faixa do topo e fecha
    d += ` L ${BOX.w} ${yBottom} L 0 ${yBottom} Z`
    return { d }
  })

  // Cálculo memoizado das faixas retas (todas abaixo do topo)
  const rectBands = useMemo(() => {
    const order: DrinkKey[] = ['agua', 'cafe', 'suco']
    const heights = order.map((k) => ({ key: k, h: BOX.h * (levels[k] / GOAL) }))

    // Identifica topo (último com h>0)
    let topIndex = -1
    for (let i = heights.length - 1; i >= 0; i--) {
      if (heights[i].h > 0) {
        topIndex = i
        break
      }
    }

    const rects: { key: DrinkKey; y: number; h: number; color: string }[] = []
    if (topIndex === -1) return { rects, topColor: DRINKS.find((d) => d.key === selected)!.color }

    // Soma cumulativa para y
    let acc = 0
    for (let i = 0; i < heights.length; i++) {
      const { key, h } = heights[i]
      const color = DRINKS.find((d) => d.key === key)!.color
      if (h <= 0) continue

      // Faixas COMPLETAS (abaixo do topo) viram <Rect>
      if (i < topIndex) {
        const y = BOX.h - (acc + h)
        rects.push({ key: key as DrinkKey, y, h, color })
        acc += h
      }
    }

    const topKey = heights[topIndex].key as DrinkKey
    const topColor = DRINKS.find((d) => d.key === topKey)!.color
    return { rects, topColor }
  }, [levels, selected])

  const addTo = (key: DrinkKey) => {
    if (totalMl >= GOAL) {
      Alert.alert('Meta atingida!', 'Você já atingiu 100% da meta de hoje.')
      return
    }

    // Quanto ainda falta para a meta
    const remaining = GOAL - totalMl
    const inc = Math.min(STEP, remaining)
    if (inc <= 0) return

    setLevels((prev) => ({
      ...prev,
      [key]: prev[key] + inc,
    }))
    setSelected(key)

    const newTotal = totalMl + inc
    if (newTotal >= GOAL) {
      Alert.alert('Meta atingida!', `Parabéns! Você completou ${GOAL} ml (100%).`)
    }
  }

  const resetAll = () => setLevels({ agua: 0, cafe: 0, suco: 0 })

  const C = {
    teal: '#00BCD4',
    grayText: '#A7B1BE',
    bg: '#FFFFFF',
    base: '#EEF2F6',
    btn: '#00C2D8',
    btnText: '#FFFFFF',
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: C.bg }]}>
      {/* Header */}
      <View className=" h-12 w-full flex-row items-center justify-between p-4 ">
        <Pressable onPress={() => router.push('/profile')}>
          <View className="h-10 w-10 rounded-full bg-blue-500">11</View>
        </Pressable>

        <Pressable onPress={() => router.push('/profile')}>
          <View className="h-10 w-10 rounded-full bg-blue-500">11</View>
        </Pressable>
      </View>

      <View className="flex items-center ">
        <Text className="text-5xl font-semibold text-primary">{totalMl}ml</Text>
        <Text className="sub" style={[styles.sub, { color: C.grayText }]}>
          Beba pelo menos {GOAL} ml por dia
        </Text>
        {/* <Text style={[styles.sub, { color: C.grayText }]}>Meta: {GOAL} ml</Text> */}
        <Text style={[styles.sub, { color: C.grayText }]}>
          Meta: {GOAL} ml • {(totalPct * 100).toFixed(0)}%
        </Text>
      </View>

      {/* Conteúdo mascarado */}
      {/* Conteúdo: toque e segure para imagem real; solte para silhueta */}
      <View className="flex flex-1 items-center justify-center bg-transparent">
        <Pressable
          onPressIn={() => setShowReal(true)}
          onPressOut={() => setShowReal(false)}
          accessibilityRole="imagebutton"
          accessibilityHint="Toque e segure para ver a imagem real; solte para voltar à silhueta"
          style={{ width: BOX.w, height: BOX.h }}
        >
          {showReal ? (
            // IMAGEM REAL (sem máscara)
            <Image
              source={REAL_IMAGE}
              style={{ width: BOX.w, height: BOX.h }}
              resizeMode="contain"
            />
          ) : (
            // SILHUETA + CONTEÚDO (máscara PNG)
            <MaskedView
              style={{ width: BOX.w, height: BOX.h }}
              maskElement={
                <Image
                  source={MASK_IMAGE}
                  style={{ width: BOX.w, height: BOX.h }}
                  resizeMode="contain"
                />
              }
            >
              {/* Base cinza */}
              <View style={{ width: BOX.w, height: BOX.h, backgroundColor: C.base }} />

              {/* Faixas inferiores (retas) */}
              <Svg width={BOX.w} height={BOX.h} style={{ position: 'absolute', left: 0, top: 0 }}>
                {rectBands.rects.map((r) => (
                  <Rect key={r.key} x={0} y={r.y} width={BOX.w} height={r.h} fill={r.color} />
                ))}
              </Svg>

              {/* Faixa superior com onda animada */}
              <Svg width={BOX.w} height={BOX.h} style={{ position: 'absolute', left: 0, top: 0 }}>
                <AnimatedPath animatedProps={waveProps} fill={rectBands.topColor} />
              </Svg>
            </MaskedView>
          )}
        </Pressable>
      </View>

      {/* Controles */}
      <View style={[styles.footer, { flexWrap: 'wrap' }]}>
        {DRINKS.map((d) => (
          <Pressable
            key={d.key}
            onPress={() => addTo(d.key)}
            style={[styles.primaryBtn, { backgroundColor: d.color, minWidth: 120 }]}
          >
            <Text style={[styles.primaryText, { color: '#fff' }]}>
              {d.label} +{STEP}ml
            </Text>
          </Pressable>
        ))}
        <Pressable onPress={resetAll} style={styles.secondaryBtn}>
          <Text style={styles.secondaryText}>Zerar</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { alignItems: 'center', paddingTop: 16 },
  big: { fontSize: 44, fontWeight: '700', lineHeight: 48 },
  sub: { marginTop: 6, fontSize: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 16,
  },
  primaryBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: 'center',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    margin: 4,
  },
  primaryText: { fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#F2F5F8',
    marginLeft: 8,
    marginTop: 4,
  },
  secondaryText: { fontSize: 14, fontWeight: '600', color: '#4B5563' },
})
