package dev.paperstage.scene;

import dev.paperstage.animation.Animator;
import dev.paperstage.math.Aabb;
import dev.paperstage.math.Affine;
import dev.paperstage.model.PaperModel;

/** Một vật đã dựng trong cảnh, sẵn sàng để vẽ. firstSlot là chỉ số làm mờ của tờ giấy đầu tiên. */
public record PlacedModel(Placement placement, PaperModel model, Affine frame, Aabb bounds,
                          int firstSlot, Animator animator) { }
