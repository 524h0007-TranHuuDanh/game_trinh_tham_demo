package dev.paperstage.command;

import dev.paperstage.engine.Engine;

/** Một lệnh của engine. Giao diện web, CLI và file kịch bản đều đi qua cùng các lệnh này. */
public record Command(String name, String usage, String help, Action action) {
    /** Phần thực thi, trả về thông báo cho người dùng. */
    @FunctionalInterface
    public interface Action {
        String run(Engine engine, CommandArgs args) throws Exception;
    }
}
