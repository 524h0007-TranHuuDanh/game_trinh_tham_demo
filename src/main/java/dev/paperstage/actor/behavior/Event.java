package dev.paperstage.actor.behavior;

import java.util.List;
import java.util.Set;

/** Sự kiện của câu chuyện: lấy nhánh đầu tiên hợp bối cảnh rồi xếp các bước phản ứng vào lịch. */
public record Event(String id, String code, String name, List<Branch> branches) {
    public record Step(double at, String act, double seconds) { }

    public record Branch(Set<Situation> needs, List<Step> steps) { }
}
