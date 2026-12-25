package dev.paperstage.cli;

import dev.paperstage.command.Script;
import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Dòng lệnh điều khiển engine đang chạy. Thay đổi hiện ngay trên trình duyệt đang mở.
 *
 * <pre>
 *   paper &lt;lệnh&gt; [tham số]     một lệnh; tham số @file lấy nội dung file (UTF-8), - lấy từ đầu vào chuẩn
 *   paper -f kich-ban.paper     chạy lần lượt các lệnh trong file trên máy này, dừng ở lệnh lỗi đầu tiên
 *   ... | paper                 chạy các lệnh nhận qua ống
 *   paper                       gõ liên tục
 *   thêm --json ở đầu để nhận câu trả lời dạng JSON {"ok":…,"message":…}
 * </pre>
 */
public final class PaperCli {
    private static final PrintStream OUT = new PrintStream(System.out, true, StandardCharsets.UTF_8);

    private final HttpClient client = HttpClient.newBuilder().version(HttpClient.Version.HTTP_1_1).build();
    private final URI address;
    private final boolean json;

    private PaperCli(String port, boolean json) {
        address = URI.create("http://127.0.0.1:" + port + "/api/command");
        this.json = json;
    }

    public static void main(String[] args) throws Exception {
        List<String> words = new ArrayList<>(List.of(args));
        boolean json = words.remove("--json");
        PaperCli cli = new PaperCli(System.getProperty("port", "8090"), json);
        if (words.size() == 2 && words.getFirst().equals("-f")) {
            System.exit(cli.runAll(Files.readAllLines(Path.of(words.get(1)))));
        } else if (!words.isEmpty()) {
            System.exit(cli.send(line(words)) ? 0 : 1);
        } else if (System.console() == null) {
            System.exit(cli.runAll(input().lines().toList()));
        } else {
            cli.interactive();
        }
    }

    private static BufferedReader input() { return new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8)); }

    /** Ghép tham số thành một dòng lệnh. Shell đã bỏ ngoặc kép nên phải thêm lại cho tham số có khoảng trắng. */
    private static String line(List<String> words) throws IOException {
        List<String> out = new ArrayList<>();
        for (String word : words) {
            if (word.startsWith("@") && word.length() > 1) out.add(Files.readString(Path.of(word.substring(1))).strip());
            else if (word.equals("-")) out.add(input().lines().collect(Collectors.joining("\n")).strip());
            else if (word.isEmpty() || word.contains(" ") && !word.startsWith("{") && !word.startsWith("[")) out.add('"' + word + '"');
            else out.add(word);
        }
        return String.join(" ", out);
    }

    private int runAll(List<String> lines) throws InterruptedException {
        for (Script.Line line : Script.split(lines)) {
            // Một số shell thêm dấu BOM vào đầu dữ liệu gửi qua ống.
            String text = line.text().replace("﻿", "");
            if (!text.isBlank() && !send(text)) {
                OUT.println("Dừng ở dòng " + line.number());
                return 1;
            }
        }
        return 0;
    }

    private void interactive() throws Exception {
        OUT.println("PaperStage CLI. Gõ help để xem lệnh, exit để thoát.");
        BufferedReader in = input();
        while (true) {
            OUT.print("> ");
            OUT.flush();
            String line = in.readLine();
            if (line == null || line.strip().equals("exit")) return;
            if (!line.isBlank()) send(line);
        }
    }

    private boolean send(String line) throws InterruptedException {
        try {
            HttpResponse<String> response = client.send(HttpRequest.newBuilder(address)
                    .POST(HttpRequest.BodyPublishers.ofString(line)).build(), HttpResponse.BodyHandlers.ofString());
            JsonView reply = JsonView.of(Json.parse(response.body()));
            boolean ok = reply.flag("ok", false);
            OUT.println(json ? response.body() : (ok ? "" : "LỖI: ") + reply.text("message", ""));
            return ok;
        } catch (IOException e) {
            String message = "không kết nối được engine ở " + address.getHost() + ":" + address.getPort() + ", hãy chạy start.cmd trước";
            OUT.println(json ? Json.write(Json.object("ok", false, "message", message)) : "LỖI: " + message);
            return false;
        }
    }
}
