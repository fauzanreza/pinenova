use serde::{Deserialize, Serialize};

/// Tile type enum. Each value maps to a terrain category
/// defined in the content system. The integer representation
/// is used in the grid matrix for compact storage.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Copy)]
pub enum TileType {
    Grass = 0,
    Water = 1,
    Sand = 2,
    Stone = 3,
    Dirt = 4,
    DeepWater = 5,
    Road = 6,
    Floor = 7,
    Wall = 8,
    Asphalt = 9,
    Sidewalk = 10,
    SakuraGrass = 11,
    BambooGrass = 12,
    SavannaGrass = 13,
    RedClay = 14,
    SwampMud = 15,
    RedCliff = 16,
}

impl TileType {
    /// Whether this tile type blocks walking movement.
    pub fn is_walkable(&self) -> bool {
        match self {
            TileType::Grass
            | TileType::Sand
            | TileType::Dirt
            | TileType::Road
            | TileType::Floor
            | TileType::Asphalt
            | TileType::Sidewalk
            | TileType::SakuraGrass
            | TileType::BambooGrass
            | TileType::SavannaGrass
            | TileType::RedClay
            | TileType::SwampMud => true,
            TileType::Stone | TileType::RedCliff | TileType::Water | TileType::DeepWater | TileType::Wall => false,
        }
    }

    /// Whether a Hoe can till this natural biome turf into farmland Dirt.
    pub fn is_tillable(&self) -> bool {
        matches!(
            self,
            TileType::Grass
                | TileType::SakuraGrass
                | TileType::BambooGrass
                | TileType::SavannaGrass
                | TileType::RedClay
                | TileType::SwampMud
        )
    }

    pub fn from_i32(val: i32) -> Self {
        match val {
            0 => TileType::Grass,
            1 => TileType::Water,
            2 => TileType::Sand,
            3 => TileType::Stone,
            4 => TileType::Dirt,
            5 => TileType::DeepWater,
            6 => TileType::Road,
            7 => TileType::Floor,
            8 => TileType::Wall,
            9 => TileType::Asphalt,
            10 => TileType::Sidewalk,
            11 => TileType::SakuraGrass,
            12 => TileType::BambooGrass,
            13 => TileType::SavannaGrass,
            14 => TileType::RedClay,
            15 => TileType::SwampMud,
            16 => TileType::RedCliff,
            _ => TileType::Grass,
        }
    }
}

/// A single chunk of the world. The world is conceptually
/// divided into chunks for future streaming support, even
/// though MVP loads a single region.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Chunk {
    pub chunk_x: i32,
    pub chunk_y: i32,
    pub width: i32,
    pub height: i32,
    /// 2D grid stored as flat Vec for serialization efficiency.
    /// Access: grid[y * width + x]
    pub grid: Vec<i32>,
}

impl Chunk {
    pub fn new(chunk_x: i32, chunk_y: i32, width: i32, height: i32) -> Self {
        Self {
            chunk_x,
            chunk_y,
            width,
            height,
            grid: vec![0; (width * height) as usize],
        }
    }

    pub fn get_tile(&self, x: i32, y: i32) -> TileType {
        if x < 0 || x >= self.width || y < 0 || y >= self.height {
            return TileType::DeepWater; // Out of bounds = impassable
        }
        TileType::from_i32(self.grid[(y * self.width + x) as usize])
    }

    pub fn set_tile(&mut self, x: i32, y: i32, tile: TileType) {
        if x >= 0 && x < self.width && y >= 0 && y < self.height {
            self.grid[(y * self.width + x) as usize] = tile as i32;
        }
    }
}

fn default_structure_type() -> String {
    "Village".to_string()
}

/// Complete world data sent to the frontend for rendering.
/// Contains the terrain grid and metadata needed for the
/// Phaser TileRenderer to draw the map.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct WorldData {
    pub seed: u32,
    pub generator_version: String,
    pub width: i32,
    pub height: i32,
    pub tile_size: i32,
    pub terrain_type: String,
    #[serde(default = "default_structure_type")]
    pub structure_type: String,
    pub chunks: Vec<Chunk>,
}
