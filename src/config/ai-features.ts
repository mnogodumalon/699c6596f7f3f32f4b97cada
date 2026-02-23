/**
 * AI feature toggles per entity.
 * Set to true to show "Foto scannen" button in the create/edit dialog.
 * The agent can change these values — all other AI files are pre-generated.
 */

export const AI_PHOTO_SCAN: Record<string, boolean> = {
  Kurzregistrierung: true,
  Teilnehmerregistrierung: true,
  Teambildung: true,
  Projektregistrierung: true,
  Projektdefinition: true,
  Projektabgabe: true,
  PitchPraesentation: true,
};