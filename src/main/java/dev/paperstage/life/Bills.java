package dev.paperstage.life;

import dev.paperstage.storage.Json;
import dev.paperstage.storage.JsonView;

import java.util.Map;

/**
 * Tiền nhà, đọc từ mục "bills" trong data/life: tới kỳ thì trừ ví; thiếu thì ghi nợ, có tiền là tự trả.
 * Nợ quá "grace" ngày thì bị cắt mạng, không lên sóng được.
 */
public final class Bills {
    private JsonView doc;
    private int debt, since;

    void load(JsonView value) {
        doc = value;
        debt = since = 0;
    }

    public int debt() { return debt; }

    public boolean cut(int day) { return debt > 0 && day - since >= doc.number("grace", 2); }

    /** Sang ngày mới: trả câu cần báo, rỗng là không có gì. */
    String newDay(int day, Wallet wallet) {
        if (doc == null) return "";
        String name = doc.text("name", "tiền nhà");
        String paid = debt > 0 && wallet.spend(debt) ? "Đã trả nợ " + name + " " + debt + "k. " : "";
        if (!paid.isEmpty()) debt = 0;
        int every = (int) doc.number("every", 0), rent = (int) doc.number("rent", 0);
        if (every <= 0 || day <= 1 || (day - 1) % every != 0) return paid.trim();
        if (wallet.spend(rent)) return paid + "Đã đóng " + name + " " + rent + "k";
        if (debt == 0) since = day;
        debt += rent;
        return paid + "Thiếu " + name + ": đang nợ " + debt + "k, để lâu là bị cắt mạng";
    }

    public String pay(Wallet wallet) {
        if (debt == 0) return "Không nợ gì";
        if (!wallet.spend(debt)) return "Ví còn " + wallet.balance() + "k, chưa đủ trả " + debt + "k";
        int paid = debt;
        debt = 0;
        return "Đã trả " + paid + "k tiền nợ";
    }

    /** "Nợ 300k" hoặc "còn 3 ngày tới kỳ 300k". */
    public String describe(int day) {
        if (doc == null) return "";
        if (debt > 0) return "Nợ " + doc.text("name", "tiền nhà") + " " + debt + "k" + (cut(day) ? " (đã cắt mạng)" : "");
        int every = (int) doc.number("every", 0);
        return every <= 0 ? "" : "Còn " + (every - (day - 1) % every) + " ngày tới kỳ " + doc.text("name", "tiền nhà") + " " + (int) doc.number("rent", 0) + "k";
    }

    Map<String, Object> save() { return Json.object("debt", debt, "since", since); }

    void restore(JsonView saved) {
        debt = (int) saved.number("debt", 0);
        since = (int) saved.number("since", 0);
    }
}
