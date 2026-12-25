package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.storage.Json;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

/** Bảng lệnh: tìm theo tên O(log n), thay biến và chạy file kịch bản. */
public final class CommandRegistry {
    private static final int MAX_SCRIPT_DEPTH = 8;
    /** Những lệnh tự quản lý lịch sử, không ghi thành bước hoàn tác. */
    private final Set<String> unrecorded = new java.util.HashSet<>(Set.of("undo", "redo", "load"));

    private final Map<String, Command> commands = new TreeMap<>();
    private final Map<String, String> variables = new HashMap<>();
    /** Tên lệnh → nhóm, theo thứ tự đăng ký. */
    private final Map<String, String> groups = new LinkedHashMap<>();
    private int scriptDepth;

    public CommandRegistry() {
        List<CommandGroup> groups = List.of(new ProjectCommands(), new ModelCommands(), new SheetCommands(),
                new PaintCommands(), new MapCommands(), new KitCommands(), new AnimationCommands(), new HeroCommands(), new ActorCommands(), new PoseCommands(), new GestureCommands(), new GestureCommands.Saving(), new FaceCommands(),
                new CutsceneCommands(), new RoomCommands(), new LifeCommands(), new GameCommands(), new StreamCommands(), new StoryCommands(), new CaseCommands(), new CityCommands(), new DataCommands(), new ViewCommands(), new HistoryCommands());
        groups.forEach(group -> group.commands().forEach(c -> {
            register(c, group.title());
            if (group.playing()) unrecorded.add(c.name());
        }));
        register(new Command("help", "help [từ khóa | tên lệnh]", "Liệt kê lệnh theo nhóm", (engine, args) -> help(args.optional(0, ""))), "Chung");
        register(new Command("var", "var <tên> <giá trị>", "Đặt biến, dùng lại bằng $tên", (engine, args) -> {
            variables.put(args.required(0, "tên biến"), args.required(1, "giá trị"));
            return "Đã đặt $" + args.required(0, "");
        }), "Chung");
        register(new Command("run", "run <file>", "Chạy file kịch bản trong thư mục dự án",
                (engine, args) -> runScript(engine, args.required(0, "đường dẫn file"))), "Chung");
    }

    public CommandResult execute(Engine engine, String line) { return execute(engine, line, ""); }

    /** Cả dòng lệnh (kể cả một file kịch bản) là một bước hoàn tác; cùng group thì gộp chung. */
    public CommandResult execute(Engine engine, String line, String group) {
        engine.endStroke();
        boolean recorded = !unrecorded.contains(line.strip().split("\\s+", 2)[0]);
        if (recorded) engine.history().begin();
        try {
            return new CommandResult(true, dispatch(engine, line));
        } catch (Exception e) {
            return new CommandResult(false, e.getMessage() == null ? e.toString() : e.getMessage());
        } finally {
            // Lệnh lỗi giữa chừng vẫn có thể đã sửa một phần, nên vẫn ghi lại.
            if (recorded) engine.history().commit(line.strip(), group);
        }
    }

    private String dispatch(Engine engine, String line) throws Exception {
        CommandArgs args = CommandArgs.parse(substitute(line.strip()));
        Command command = commands.get(args.command());
        if (command == null) throw new IllegalArgumentException("Không có lệnh '" + args.command() + "', gõ help để xem");
        String message = command.action().run(engine, args);
        if (!args.unused().isEmpty()) message += " (bỏ qua tùy chọn lạ: " + String.join(", ", args.unused()) + ")";
        return message;
    }

    private String runScript(Engine engine, String name) throws Exception {
        Path file = engine.root().resolve(name).normalize();
        if (!file.startsWith(engine.root())) throw new IllegalArgumentException("File phải nằm trong thư mục dự án");
        if (!Files.isRegularFile(file)) throw new IOException("Không tìm thấy file " + name);
        if (scriptDepth >= MAX_SCRIPT_DEPTH) throw new IllegalArgumentException("Kịch bản gọi lồng nhau quá sâu");
        scriptDepth++;
        List<String> warnings = new ArrayList<>();
        int count = 0;
        int number = 0;
        try {
            for (Script.Line line : Script.split(Files.readAllLines(file))) {
                number = line.number();
                String message = dispatch(engine, line.text());
                if (message.contains("bỏ qua tùy chọn lạ")) warnings.add("dòng " + number + ": " + message);
                count++;
            }
        } catch (Exception e) {
            throw new IllegalArgumentException(name + " dòng " + number + ": " + e.getMessage(), e);
        } finally {
            scriptDepth--;
        }
        return "Đã chạy " + count + " lệnh trong " + name
                + (warnings.isEmpty() ? "" : "\nCảnh báo:\n" + String.join("\n", warnings));
    }

    /** Thay $tên bằng giá trị; tên dài được thay trước để $wood2 không bị nhầm với $wood. */
    private String substitute(String line) {
        if (line.indexOf('$') < 0) return line;
        List<String> names = new ArrayList<>(variables.keySet());
        names.sort((a, b) -> b.length() - a.length());
        for (String name : names) line = line.replace("$" + name, variables.get(name));
        return line;
    }

    private String help(String filter) {
        Command exact = commands.get(filter);
        if (exact != null) return exact.usage() + "\n    " + exact.help();
        Map<String, StringBuilder> byGroup = new LinkedHashMap<>();
        groups.forEach((name, group) -> {
            Command c = commands.get(name);
            if (!name.contains(filter) && !group.contains(filter)) return;
            byGroup.computeIfAbsent(group, g -> new StringBuilder()).append("\n  ").append(c.usage()).append("\n      ").append(c.help());
        });
        return byGroup.entrySet().stream().map(e -> "== " + e.getKey() + " ==" + e.getValue()).collect(Collectors.joining("\n"));
    }

    /** Mô tả mọi lệnh cho giao diện: lệnh nào có ở đây thì trên web cũng bấm được. */
    public List<Map<String, Object>> describe() {
        return groups.entrySet().stream().map(e -> {
            Command c = commands.get(e.getKey());
            return Json.object("name", c.name(), "usage", c.usage(), "help", c.help(), "group", e.getValue());
        }).toList();
    }

    private void register(Command command, String group) {
        commands.put(command.name(), command);
        groups.put(command.name(), group);
    }
}
