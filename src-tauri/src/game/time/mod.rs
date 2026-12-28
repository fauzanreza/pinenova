use serde::{Deserialize, Serialize};

/// In-game clock system. Tracks game hours (0.0 - 24.0)
/// and day count. The clock advances independently of real time,
/// controlled by the game loop tick rate.
///
/// Time flow (from revise.md):
///   World State → time → Audio Director / Rendering
///   The clock drives day/night transitions, NPC schedules,
///   and audio ambience selection.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct GameClock {
    /// Current hour (0.0 to 24.0)
    pub hour: f32,
    /// Current day number (starts at 1)
    pub day: i32,
    /// Game minutes per real second (speed of time)
    pub time_scale: f32,
}

/// Time of day period, derived from the clock hour.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum TimePeriod {
    Dawn,    // 5:00 - 7:59
    Day,     // 8:00 - 16:59
    Evening, // 17:00 - 19:59
    Night,   // 20:00 - 4:59
}

impl GameClock {
    pub fn new() -> Self {
        Self {
            hour: 8.0, // Game starts at 8:00 AM
            day: 1,
            time_scale: 1.0, // 1 game-minute per real second
        }
    }

    /// Advance the clock by delta_seconds of real time.
    pub fn tick(&mut self, delta_seconds: f32) {
        let game_minutes = delta_seconds * self.time_scale;
        self.hour += game_minutes / 60.0;

        // Roll over to next day
        if self.hour >= 24.0 {
            self.hour -= 24.0;
            self.day += 1;
        }
    }

    /// Get the current time period for audio/rendering.
    pub fn get_period(&self) -> TimePeriod {
        match self.hour as i32 {
            5..=7 => TimePeriod::Dawn,
            8..=16 => TimePeriod::Day,
            17..=19 => TimePeriod::Evening,
            _ => TimePeriod::Night,
        }
    }

    /// Get a human-readable time string (e.g., "08:30").
    pub fn to_string_formatted(&self) -> String {
        let h = (self.hour.floor() as i32).clamp(0, 23);
        let m = (((self.hour - self.hour.floor()) * 60.0).floor() as i32).clamp(0, 59);
        format!("{:02}:{:02}", h, m)
    }
}
