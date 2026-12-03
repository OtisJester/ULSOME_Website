import type { Game } from "@/locales/dictionary";

/** Steam app id from a store URL, if the game has a Steam link. */
export function steamAppId(game: Game): string | undefined {
    const steam = game.links.find((l) => l.platform === "steam");
    return steam?.url.match(/\/app\/(\d+)/)?.[1];
}

/** Cover image for a game: its local cover, else its Steam store header. */
export function gameCover(game: Game): string | undefined {
    if (game.cover) return game.cover;
    const id = steamAppId(game);
    return id ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg` : undefined;
}
