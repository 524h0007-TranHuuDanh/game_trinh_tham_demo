package dev.paperstage.actor.behavior;

import java.util.List;

/** Hành động. face: nét mặt tự đi kèm khi không ai yêu cầu nét mặt khác. */
public record Action(String id, String code, String name, Rules rules, List<Way> ways, double seconds, String face)
        implements Behavior { }
