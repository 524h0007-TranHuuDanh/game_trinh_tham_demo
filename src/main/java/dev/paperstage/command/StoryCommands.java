package dev.paperstage.command;

import dev.paperstage.engine.Engine;
import dev.paperstage.story.Story;

import java.util.List;

/** Tin nhắn của mạch truyện, và lưu game. */
final class StoryCommands implements CommandGroup {
    @Override
    public String title() { return "Truyện và lưu game"; }

    @Override
    public boolean playing() { return true; }

    @Override
    public List<Command> commands() {
        return List.of(
                new Command("story.state", "story.state", "Hộp tin nhắn", (e, a) -> ready(e).describe()),
                new Command("story.read", "story.read", "Đánh dấu đã đọc tin", (e, a) -> {
                    ready(e).read();
                    return "Đã đọc";
                }),
                new Command("story.reply", "story.reply <tin> <câu>", "Trả lời một tin nhắn", (e, a) ->
                        ready(e).reply(a.required(0, "mã tin"), a.required(1, "mã câu trả lời"))),
                new Command("story.type", "story.type <tin> <câu...>", "Tự gõ câu trả lời", (e, a) -> {
                    String id = a.required(0, "mã tin");
                    List<String> words = new java.util.ArrayList<>();
                    for (int i = 1; !a.optional(i, "").isEmpty(); i++) words.add(a.optional(i, ""));
                    return ready(e).type(id, String.join(" ", words));
                }),
                new Command("talk.start", "talk.start <đoạn>", "Bắt chuyện", (e, a) -> e.talk(a.required(0, "tên đoạn"))),
                new Command("story.stage", "story.stage <bối cảnh> <đoạn>", "Sang bối cảnh rồi bắt chuyện, nói xong về phòng", (e, a) -> e.stage(a.required(0, "bối cảnh"), a.required(1, "tên đoạn"))),
                new Command("talk.next", "talk.next", "Nghe câu kế", (e, a) -> e.talk().next()),
                new Command("talk.choose", "talk.choose <số>", "Chọn câu đáp", (e, a) -> e.talk().choose((int) CommandArgs.toNumber(a.required(0, "số thứ tự")))),
                new Command("talk.ask", "talk.ask <câu hỏi...>", "Hỏi bằng lời của mình", (e, a) -> e.talk().ask(sentence(a))),
                new Command("talk.gesture", "talk.gesture <số>", "Làm một cử chỉ thay cho lời nói", (e, a) -> e.talk().gesture((int) CommandArgs.toNumber(a.required(0, "số thứ tự")))),
                new Command("talk.offer", "talk.offer", "Lục mấy mẩu đang ghim ra để đưa", (e, a) -> e.talk().offer()),
                new Command("talk.doubt", "talk.doubt", "Ngắt lời: khoan đã", (e, a) -> e.talk().doubt()),
                new Command("talk.keep", "talk.keep <chữ...>", "Nhặt một chữ vừa nghe vào sổ tay; nhặt lại là gạch đi", (e, a) -> e.talk().keep(sentence(a))),
                new Command("tail", "tail", "Đang bám theo ai, tới đâu rồi", (e, a) -> e.tail().describe()),
                new Command("tail.shoot", "tail.shoot", "Chụp một kiểu lúc đang bám theo", (e, a) -> e.tail().shoot()),
                new Command("pressure", "pressure [0..1]", "Sức ép trong đầu Khải; kèm số thì chỉnh độ mạnh hiệu ứng (0 là tắt, cho người dễ chóng mặt)", (e, a) -> {
                    if (!a.optional(0, "").isEmpty()) e.pressure().strength(CommandArgs.toNumber(a.optional(0, "1")));
                    return e.pressure().describe();
                }),
                new Command("pressure.breathe", "pressure.breathe", "Hít một hơi sâu", (e, a) -> e.pressure().breathe()),
                new Command("story.tally", "story.tally", "Sổ đếm của cả cuộc chơi", (e, a) -> e.tally().toString()),
                new Command("story.mark", "story.mark <mốc>", "Ghi một mốc truyện", (e, a) -> e.mark(a.required(0, "tên mốc"))),
                new Command("story.marks", "story.marks", "Mọi mốc truyện đã có và kết đang khớp (JSON)", (e, a) -> e.progress()),
                new Command("save.now", "save.now", "Lưu game ngay (bình thường tự lưu)", (e, a) -> e.save()),
                new Command("save.reset", "save.reset", "Xoá bản lưu, chơi lại từ ngày đầu", (e, a) -> e.newGame()));
    }

    private static String sentence(CommandArgs a) {
        List<String> words = new java.util.ArrayList<>();
        for (int i = 0; !a.optional(i, "").isEmpty(); i++) words.add(a.optional(i, ""));
        return String.join(" ", words);
    }

    private static Story ready(Engine e) {
        e.refresh();
        return e.story();
    }
}
