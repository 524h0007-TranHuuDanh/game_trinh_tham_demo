package dev.paperstage.history;

import dev.paperstage.engine.Workspace;
import dev.paperstage.paint.PaintDocument;
import dev.paperstage.paint.PixelPatch;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

/**
 * Hoàn tác / làm lại chung cho cả dự án: dời vật, sửa tờ giấy, vẽ, lớp màu, chuyển động.
 * Một bước được ghi giữa begin và commit, chỉ khi dữ liệu thật sự đổi.
 */
public final class History {
    private static final int LIMIT = 80;

    /** Một bước: trạng thái trước, sau và các vùng pixel đã bị sửa. */
    public record Step(String label, String group, ProjectState before, ProjectState after, List<PixelPatch> patches) { }

    private final Workspace workspace;
    private final Deque<Step> undo = new ArrayDeque<>();
    private final Deque<Step> redo = new ArrayDeque<>();
    private ProjectState pending;

    public History(Workspace workspace) { this.workspace = workspace; }

    public void begin() {
        drain(ProjectState.capture(workspace).paints());
        pending = ProjectState.capture(workspace);
    }

    /**
     * Kết thúc bước đang mở. Các bước liên tiếp cùng group (khác rỗng) được gộp làm một,
     * ví dụ cả một lần kéo chuột.
     */
    public void commit(String label, String group) {
        if (pending == null) return;
        ProjectState before = pending;
        ProjectState after = ProjectState.capture(workspace);
        pending = null;
        // Bức vẽ mới tạo trong bước này không cần hoàn tác pixel: bỏ cả tờ là đủ.
        Set<PaintDocument> existing = Collections.newSetFromMap(new IdentityHashMap<>());
        existing.addAll(before.paints());
        List<PaintDocument> all = new ArrayList<>(before.paints());
        all.addAll(after.paints());
        List<PixelPatch> patches = drain(all).stream().filter(p -> existing.contains(p.document())).toList();
        if (before.equals(after) && patches.isEmpty()) return;

        redo.clear();
        Step last = undo.peek();
        if (!group.isEmpty() && last != null && last.group().equals(group)) {
            undo.pop();
            List<PixelPatch> joined = new ArrayList<>(last.patches());
            joined.addAll(patches);
            undo.push(new Step(last.label(), group, last.before(), after, joined));
        } else {
            undo.push(new Step(label, group, before, after, patches));
            if (undo.size() > LIMIT) undo.removeLast();
        }
    }

    /** @return bước vừa hoàn tác, null nếu không còn gì. */
    public Step undo() { return move(undo, redo, true); }

    /** @return bước vừa làm lại, null nếu không còn gì. */
    public Step redo() { return move(redo, undo, false); }

    public void clear() {
        undo.clear();
        redo.clear();
        pending = null;
    }

    private Step move(Deque<Step> from, Deque<Step> to, boolean backwards) {
        if (pending != null) throw new IllegalArgumentException("Không dùng undo, redo bên trong file kịch bản");
        Step step = from.poll();
        if (step == null) return null;
        to.push(step);
        List<PixelPatch> patches = backwards ? step.patches().reversed() : step.patches();
        patches.forEach(PixelPatch::swap);
        return step;
    }

    private static List<PixelPatch> drain(List<PaintDocument> documents) {
        return documents.stream().distinct().flatMap(d -> d.drainPatches().stream()).toList();
    }
}
