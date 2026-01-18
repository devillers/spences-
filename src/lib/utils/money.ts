export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function computeVatParts(input: {
  amountHT?: number | null
  amountVAT?: number | null
  amountTTC?: number | null
  vatRate?: number | null
}) {
  const amountHT = input.amountHT ?? null
  const amountVAT = input.amountVAT ?? null
  const amountTTC = input.amountTTC ?? null
  const vatRate = input.vatRate ?? null

  if (amountHT != null && vatRate != null) {
    const computedVAT = round2((amountHT * vatRate) / 100)
    const computedTTC = round2(amountHT + computedVAT)
    return {
      amountHT: round2(amountHT),
      vatRate: round2(vatRate),
      amountVAT: amountVAT != null ? round2(amountVAT) : computedVAT,
      amountTTC: amountTTC != null ? round2(amountTTC) : computedTTC
    }
  }

  if (amountTTC != null && amountVAT != null) {
    const computedHT = round2(amountTTC - amountVAT)
    const computedRate = computedHT > 0 ? round2((amountVAT / computedHT) * 100) : null
    return {
      amountHT: amountHT != null ? round2(amountHT) : computedHT,
      vatRate: vatRate != null ? round2(vatRate) : computedRate ?? undefined,
      amountVAT: round2(amountVAT),
      amountTTC: round2(amountTTC)
    }
  }

  if (amountTTC != null && vatRate != null) {
    const computedHT = round2(amountTTC / (1 + vatRate / 100))
    const computedVAT = round2(amountTTC - computedHT)
    return {
      amountHT: amountHT != null ? round2(amountHT) : computedHT,
      vatRate: round2(vatRate),
      amountVAT: amountVAT != null ? round2(amountVAT) : computedVAT,
      amountTTC: round2(amountTTC)
    }
  }

  if (amountTTC != null) {
    return {
      amountHT: amountHT != null ? round2(amountHT) : undefined,
      vatRate: vatRate != null ? round2(vatRate) : undefined,
      amountVAT: amountVAT != null ? round2(amountVAT) : undefined,
      amountTTC: round2(amountTTC)
    }
  }

  return {
    amountHT: amountHT != null ? round2(amountHT) : undefined,
    vatRate: vatRate != null ? round2(vatRate) : undefined,
    amountVAT: amountVAT != null ? round2(amountVAT) : undefined,
    amountTTC: amountTTC != null ? round2(amountTTC) : undefined
  }
}

