package dev.paperstage.story;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Set;

/** So chữ tiếng Việt cho những chỗ người chơi tự gõ: bỏ dấu, bỏ hoa thường, dò cụm từ. */
public final class Words {
    private Words() { }

    public static String fold(String s) {
        return Normalizer.normalize(s.toLowerCase().replace('đ', 'd'), Normalizer.Form.NFD).replaceAll("\\p{M}", "").replaceAll("[^a-z0-9]+", " ").strip();
    }

    /** Câu gõ trúng những khoá này tới đâu; khoá "a+b" là phải có cả hai. Khoá dài thì chắc ăn hơn. */
    public static int score(String typed, Collection<?> keys) {
        String line = " " + fold(typed) + " ";
        int points = 0;
        for (Object key : keys) {
            int length = 0;
            boolean all = true;
            for (String part : String.valueOf(key).split("\\+")) {
                String one = fold(part);
                all &= line.contains(" " + one + " ");
                length += one.length() + 1;
            }
            if (all) points += length;
        }
        return points;
    }

    /** Cắt một câu thành từng cụm bấm được: cụm nào có trong vốn từ thì đi liền, còn lại từng tiếng một. Không cụm nào được tô khác đi. */
    public static List<String> split(String text, Set<String> phrases) {
        String[] raw = text.strip().split("\\s+");
        List<String> out = new ArrayList<>();
        for (int i = 0; i < raw.length; ) {
            int take = 1;
            for (int n = Math.min(5, raw.length - i); n > 1; n--)
                if (phrases.contains(fold(String.join(" ", List.of(raw).subList(i, i + n))))) {
                    take = n;
                    break;
                }
            out.add(String.join(" ", List.of(raw).subList(i, i + take)));
            i += take;
        }
        return out;
    }
}
