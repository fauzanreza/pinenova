import { invoke } from '@tauri-apps/api/core';
import { listen, Event } from '@tauri-apps/api/event';

// =====================================================
// TauriBridge — Communication layer between Phaser and Rust.
// All Tauri IPC calls are centralized here so that
// Phaser scenes/entities never call invoke() directly.
// =====================================================

export interface PlayerState {
    x: number;
    y: number;
    direction: string;
    animation_state: string;
    sprite_key: string;
    speed: number;
    is_moving: boolean;
}

export interface WorldData {
    seed: number;
    generator_version: string;
    width: number;
    height: number;
    tile_size: number;
    terrain_type: string;
    chunks: Array<{
        chunk_x: number;
        chunk_y: number;
        width: number;
        height: number;
        grid: number[];
    }>;
}

export interface EntityData {
    entity_id: string;
    definition_id: string;
    x: number;
    y: number;
    state: string;
    persistent: boolean;
}

export interface GameTickPayload {
    player: PlayerState;
    time: string;
    hour: number;
    day: number;
    period: string;
}

export interface InteractionResult {
    success: boolean;
    entity_id: string;
    action: string;
    message: string;
}

export interface WorldMetadata {
    world_id: string;
    name: string;
    seed: number;
    created_at: string;
    last_played_at: string;
    play_time_seconds: number;
}

export class TauriBridge {
    // --- Commands (Phaser → Rust) ---

    static async movePlayer(direction: string): Promise<PlayerState> {
        return invoke('handle_move', { direction });
    }

    static async getPlayerState(): Promise<PlayerState> {
        return invoke('get_player_state');
    }

    static async getWorldData(): Promise<WorldData> {
        return invoke('get_world_data');
    }

    static async getEntities(): Promise<EntityData[]> {
        return invoke('get_entities');
    }

    static async interact(): Promise<InteractionResult> {
        return invoke('interact');
    }

    static async getWorlds(): Promise<WorldMetadata[]> {
        return invoke('get_worlds');
    }

    static async createWorld(name: string, width: number, height: number, terrain: string, structure: string): Promise<string> {
        return invoke('create_world', { name, width, height, terrain, structure });
    }

    static async deleteWorld(worldId: string): Promise<void> {
        return invoke('delete_world', { worldId });
    }

    static async renameWorld(worldId: string, newName: string): Promise<void> {
        return invoke('rename_world', { worldId, newName });
    }

    static async loadWorld(worldId: string): Promise<string> {
        return invoke('load_world', { worldId });
    }

    static async saveGame(): Promise<string> {
        return invoke('save_game');
    }

    // --- Events (Rust → Phaser) ---

    static onGameTick(callback: (payload: GameTickPayload) => void) {
        listen('game_tick', (event: Event<GameTickPayload>) => {
            callback(event.payload);
        }).catch(console.error);
    }
}
