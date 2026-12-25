package dev.paperstage.actor.behavior;

import dev.paperstage.actor.pose.Clip;

/**
 * Một cách làm cụ thể: phần cơ thể bắt buộc (uses), phần muốn dùng thêm nếu rảnh (likes) và băng tư thế.
 * clip rỗng (null) nghĩa là tư thế do chỗ khác lo, như dáng đi. rank: càng nhỏ càng được ưa.
 */
public record Way(int uses, int likes, Clip clip, int rank) { }
