/**
 * Centres approximatifs des 77 communes du Bénin.
 *
 * Mêmes centres que le client web. Sert uniquement à présélectionner la
 * commune de résidence à partir de la position de l'appareil. Le calcul reste
 * local : les coordonnées ne sont jamais envoyées au serveur. La liste affichée
 * et l'identifiant enregistré viennent toujours du référentiel `/zones`.
 */
export interface CommuneCenter {
  lat: number
  lng: number
}

export const COMMUNE_CENTERS: Record<string, CommuneCenter> = {
  'BJ-ALI-BANIKOARA': { lat: 11.34532, lng: 2.40467 },
  'BJ-ALI-GOGOUNOU': { lat: 10.76944, lng: 2.69846 },
  'BJ-ALI-KANDI': { lat: 11.21046, lng: 2.9665 },
  'BJ-ALI-KARIMAMA': { lat: 11.94967, lng: 2.74923 },
  'BJ-ALI-MALANVILLE': { lat: 11.65869, lng: 3.26331 },
  'BJ-ALI-SEGBANA': { lat: 10.93556, lng: 3.46754 },
  'BJ-ATA-BOUKOUMBE': { lat: 10.25032, lng: 1.13373 },
  'BJ-ATA-COBLY': { lat: 10.47233, lng: 0.90526 },
  'BJ-ATA-KEROU': { lat: 10.93565, lng: 2.00553 },
  'BJ-ATA-KOUANDE': { lat: 10.42608, lng: 1.72107 },
  'BJ-ATA-MATERI': { lat: 10.79158, lng: 1.02805 },
  'BJ-ATA-NATITINGOU': { lat: 10.24211, lng: 1.40678 },
  'BJ-ATA-PEHUNCO': { lat: 10.25622, lng: 2.03175 },
  'BJ-ATA-TANGUIETA': { lat: 11.03007, lng: 1.43781 },
  'BJ-ATA-TOUCOUNTOUNA': { lat: 10.52523, lng: 1.46426 },
  'BJ-ATL-ABOMEY-CALAVI': { lat: 6.49725, lng: 2.32096 },
  'BJ-ATL-ALLADA': { lat: 6.67656, lng: 2.11862 },
  'BJ-ATL-KPOMASSE': { lat: 6.45374, lng: 2.01244 },
  'BJ-ATL-OUIDAH': { lat: 6.37437, lng: 2.12369 },
  'BJ-ATL-SO-AVA': { lat: 6.48341, lng: 2.43069 },
  'BJ-ATL-TOFFO': { lat: 6.85087, lng: 2.17665 },
  'BJ-ATL-TORI-BOSSITO': { lat: 6.5397, lng: 2.14911 },
  'BJ-ATL-ZE': { lat: 6.75638, lng: 2.32246 },
  'BJ-BOR-BEMBEREKE': { lat: 10.27134, lng: 2.74937 },
  'BJ-BOR-KALALE': { lat: 10.36572, lng: 3.39258 },
  'BJ-BOR-NDALI': { lat: 9.72471, lng: 2.4669 },
  'BJ-BOR-NIKKI': { lat: 9.94934, lng: 3.19004 },
  'BJ-BOR-PARAKOU': { lat: 9.34694, lng: 2.60319 },
  'BJ-BOR-PERERE': { lat: 9.59165, lng: 2.98578 },
  'BJ-BOR-SINENDE': { lat: 10.24707, lng: 2.34639 },
  'BJ-BOR-TCHAOUROU': { lat: 9.16169, lng: 2.49457 },
  'BJ-COL-BANTE': { lat: 8.33793, lng: 1.86713 },
  'BJ-COL-DASSA-ZOUME': { lat: 7.6968, lng: 2.2686 },
  'BJ-COL-GLAZOUE': { lat: 8.17693, lng: 2.22896 },
  'BJ-COL-OUESSE': { lat: 8.52338, lng: 2.48527 },
  'BJ-COL-SAVALOU': { lat: 7.87385, lng: 1.8602 },
  'BJ-COL-SAVE': { lat: 7.99499, lng: 2.56596 },
  'BJ-COU-APLAHOUE': { lat: 7.17016, lng: 1.69406 },
  'BJ-COU-DJAKOTOMEY': { lat: 6.86351, lng: 1.68765 },
  'BJ-COU-DOGBO': { lat: 6.77825, lng: 1.75273 },
  'BJ-COU-KLOUEKANME': { lat: 7.04031, lng: 1.82928 },
  'BJ-COU-LALO': { lat: 6.8674, lng: 1.9697 },
  'BJ-COU-TOVIKLIN': { lat: 6.89772, lng: 1.81384 },
  'BJ-DON-BASSILA': { lat: 8.96518, lng: 1.86063 },
  'BJ-DON-COPAGO': { lat: 9.87281, lng: 1.54338 },
  'BJ-DON-DJOUGOU': { lat: 9.6735, lng: 1.85304 },
  'BJ-DON-OUAKE': { lat: 9.59017, lng: 1.43875 },
  'BJ-ZOU-ABOMEY': { lat: 7.18863, lng: 1.9702 },
  'BJ-ZOU-AGBANGNIZOUN': { lat: 7.09048, lng: 1.95458 },
  'BJ-ZOU-BOHICON': { lat: 7.1772, lng: 2.09969 },
  'BJ-ZOU-COVE': { lat: 7.33836, lng: 2.28238 },
  'BJ-ZOU-DJIDJA': { lat: 7.43911, lng: 1.92319 },
  'BJ-ZOU-OUINHI': { lat: 7.06857, lng: 2.47524 },
  'BJ-ZOU-ZA-KPOTA': { lat: 7.23368, lng: 2.19851 },
  'BJ-ZOU-ZAGNANADO': { lat: 7.27322, lng: 2.39376 },
  'BJ-ZOU-ZOGBODOMEY': { lat: 7.0226, lng: 2.18069 },
  'BJ-LIT-COTONOU': { lat: 6.36744, lng: 2.41746 },
  'BJ-MON-ATHIEME': { lat: 6.5733, lng: 1.70471 },
  'BJ-MON-BOPA': { lat: 6.66413, lng: 1.93004 },
  'BJ-MON-COME': { lat: 6.42456, lng: 1.90069 },
  'BJ-MON-GRAND-POPO': { lat: 6.34017, lng: 1.83815 },
  'BJ-MON-HOUEYOGBE': { lat: 6.548, lng: 1.84715 },
  'BJ-MON-LOKOSSA': { lat: 6.68786, lng: 1.74107 },
  'BJ-OUE-ADJARRA': { lat: 6.48566, lng: 2.68131 },
  'BJ-OUE-ADJOHOUN': { lat: 6.70717, lng: 2.49637 },
  'BJ-OUE-AGUEGUES': { lat: 6.46456, lng: 2.52494 },
  'BJ-OUE-AKPRO-MISSERETE': { lat: 6.57397, lng: 2.58907 },
  'BJ-OUE-AVRANKOU': { lat: 6.56595, lng: 2.64782 },
  'BJ-OUE-BONOU': { lat: 6.86829, lng: 2.47909 },
  'BJ-OUE-DANGBO': { lat: 6.57772, lng: 2.49766 },
  'BJ-OUE-PORTO-NOVO': { lat: 6.48228, lng: 2.62062 },
  'BJ-OUE-SEME-PODJI': { lat: 6.39712, lng: 2.59409 },
  'BJ-PLA-ADJA-OUERE': { lat: 6.99294, lng: 2.5955 },
  'BJ-PLA-IFANGNI': { lat: 6.64855, lng: 2.71811 },
  'BJ-PLA-KETOU': { lat: 7.44106, lng: 2.60337 },
  'BJ-PLA-POBE': { lat: 7.09347, lng: 2.69169 },
  'BJ-PLA-SAKETE': { lat: 6.77421, lng: 2.6518 },
}

/** Distance en kilomètres entre deux points (formule de haversine). */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const earthRadiusKm = 6371
  const toRadians = (value: number) => (value * Math.PI) / 180
  const deltaLat = toRadians(b.lat - a.lat)
  const deltaLng = toRadians(b.lng - a.lng)
  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(deltaLng / 2) ** 2
  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(haversine)))
}

export interface NearestCommune {
  code: string
  distanceKm: number
}

/** Commune dont le centre est le plus proche de la position fournie. */
export function nearestCommune(position: { lat: number; lng: number }): NearestCommune | null {
  let nearest: NearestCommune | null = null

  for (const [code, center] of Object.entries(COMMUNE_CENTERS)) {
    const distance = distanceKm(position, center)
    if (!nearest || distance < nearest.distanceKm) {
      nearest = { code, distanceKm: distance }
    }
  }

  return nearest
}
