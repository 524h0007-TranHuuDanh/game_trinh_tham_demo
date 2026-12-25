package dev.paperstage.model;

import dev.paperstage.math.Vec3;

/** Nguồn sáng gắn trong mô hình (đèn lồng, bếp lửa). flicker là biên độ chập chờn 0..1. */
public record LightSource(Vec3 position, int color, double radius, double power, double flicker) { }
