/**
 * DepthManager — Y-sorting utility.
 *
 * Depth formula (from architecture.md):
 *   depth = layer_base + anchor_world_y + local_offset
 *
 * This ensures that entities sort correctly:
 * - A player south of a tree renders in front of it.
 * - A player north of a tree renders behind it.
 * - Tall sprites (trees) extend upward without breaking sort.
 */
export class DepthManager {
    static readonly LAYER_TERRAIN = -1000;
    static readonly LAYER_GROUND_DECOR = -500;
    static readonly LAYER_ENTITIES = 0;
    static readonly LAYER_UI = 10000;

    /**
     * Calculate depth for an entity at grid position (gridY).
     * @param gridY - The Y grid coordinate of the entity's anchor point.
     * @param localOffset - Optional offset for fine-tuning within same Y.
     */
    static getEntityDepth(gridY: number, localOffset: number = 0): number {
        return DepthManager.LAYER_ENTITIES + gridY + localOffset;
    }
}
