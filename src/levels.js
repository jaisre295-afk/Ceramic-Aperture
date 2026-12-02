/**
 * Level registry and sequential progression schema for Ceramic Aperture.
 *
 * Phase 1 defines Chamber I as a placeholder while establishing the
 * 10-chamber sequential unlock contract for subsequent development phases.
 */
(() => {
  const CeramicAperture = (window.CeramicAperture = window.CeramicAperture || {});

  const TOTAL_CHAMBERS = 10;

  /**
   * Ordered list of implemented chambers.
   * Future phases append Chambers 2..10 here with iris-aperture puzzle configs.
   */
  const CHAMBER_DEFINITIONS = [
    {
      id: 1,
      roman: 'I',
      title: 'Threshold Kiln',
      subtitle: 'Outer Firing Vault',
      isPlaceholder: true,
      atmosphere: {
        ambientTeal: '#0d262c',
        hearthAmber: '#f2a444',
        clayTone: '#7a462e',
      },
      // Reserved for upcoming phases: aperture nodes, light sources, target silhouettes
      mechanisms: [],
      silhouettes: [],
    },
  ];

  function getTotalChambers() {
    return TOTAL_CHAMBERS;
  }

  function getDefinedLevels() {
    return CHAMBER_DEFINITIONS.slice();
  }

  function getLevelById(levelId) {
    return CHAMBER_DEFINITIONS.find((level) => level.id === levelId) || null;
  }

  function isLevelUnlocked(levelId, highestUnlockedLevel) {
    return (
      Number.isInteger(levelId) &&
      levelId >= 1 &&
      levelId <= TOTAL_CHAMBERS &&
      levelId <= highestUnlockedLevel
    );
  }

  function getNextLevelId(currentLevelId) {
    if (!Number.isInteger(currentLevelId) || currentLevelId >= TOTAL_CHAMBERS) {
      return null;
    }
    return currentLevelId + 1;
  }

  CeramicAperture.Levels = {
    TOTAL_CHAMBERS,
    getTotalChambers,
    getDefinedLevels,
    getLevelById,
    isLevelUnlocked,
    getNextLevelId,
  };
})();
