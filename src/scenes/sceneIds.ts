export const GAME_IDS = ["cove", "shapes", "animals", "reef"] as const;
export type GameId = (typeof GAME_IDS)[number];
export type SceneId = "map" | GameId;
