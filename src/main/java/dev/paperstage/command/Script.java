package dev.paperstage.command;

import java.util.ArrayList;
import java.util.List;

/** Tách file kịch bản thành từng lệnh, dùng chung cho lệnh run và CLI. */
public final class Script {
    /** Một lệnh và số dòng nó bắt đầu. */
    public record Line(int number, String text) { }

    private Script() { }

    /** Bỏ dòng trống và chú thích; dòng còn mở ngoặc { hoặc [ thì nối với các dòng sau để viết JSON nhiều dòng. */
    public static List<Line> split(List<String> lines) {
        List<Line> out = new ArrayList<>();
        StringBuilder pending = new StringBuilder();
        int start = 0, depth = 0;
        boolean quoted = false;
        for (int i = 0; i < lines.size(); i++) {
            String line = lines.get(i);
            if (pending.isEmpty()) {
                if (line.isBlank() || line.strip().startsWith("//")) continue;
                start = i + 1;
            }
            for (int k = 0; k < line.length(); k++) {
                char c = line.charAt(k);
                if (c == '"' && (k == 0 || line.charAt(k - 1) != '\\')) quoted = !quoted;
                else if (!quoted && (c == '{' || c == '[')) depth++;
                else if (!quoted && (c == '}' || c == ']')) depth--;
            }
            pending.append(line);
            if (depth > 0) pending.append('\n');
            else {
                out.add(new Line(start, pending.toString()));
                pending.setLength(0);
                depth = 0;
                quoted = false;
            }
        }
        if (!pending.isEmpty()) out.add(new Line(start, pending.toString()));
        return out;
    }
}
