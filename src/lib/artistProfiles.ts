export type ArtistProfile = {
  id: string; name: string; bio: string; photo: string; category: string; city: string; website?: string;
  artworks: ArtistArtwork[];
};
export type ArtistArtwork = { id: string; title: string; description: string; image: string; price: number; category: string };
const KEY = "awaw_artist_profiles";
export function getArtistProfiles(): ArtistProfile[] {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") as ArtistProfile[]; } catch { return []; }
}
export function getArtistProfile(id: string): ArtistProfile | undefined { return getArtistProfiles().find(p => p.id === id); }
export function saveArtistProfile(profile: ArtistProfile) {
  const profiles = getArtistProfiles();
  const index = profiles.findIndex(p => p.id === profile.id);
  if (index >= 0) profiles[index] = profile; else profiles.push(profile);
  localStorage.setItem(KEY, JSON.stringify(profiles));
}
