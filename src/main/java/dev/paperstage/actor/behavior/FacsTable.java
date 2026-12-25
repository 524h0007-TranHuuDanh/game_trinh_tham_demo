package dev.paperstage.actor.behavior;

import dev.paperstage.actor.face.FaceChannel;
import dev.paperstage.actor.face.FacePose;
import dev.paperstage.storage.JsonView;

import java.util.EnumSet;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Bảng đơn vị vận động (AU) của Ekman và Friesen, dịch sang mức co của các cơ trong engine.
 * Công thức viết đúng kiểu FACS: "1D+4B+L12C". Chữ A-E là cường độ, L/R là chỉ một bên tính theo nhân vật.
 */
final class FacsTable {
    private static final Pattern TERM = Pattern.compile("([LR]?)(\\d+)([A-E])");
    private static final Map<String, Double> INTENSITY = Map.of("A", 0.2, "B", 0.4, "C", 0.62, "D", 0.85, "E", 1.12);

    private final Map<String, Map<FaceChannel, Double>> units = new HashMap<>();

    FacsTable(JsonView json) {
        for (Object number : json.map().keySet()) {
            Map<FaceChannel, Double> pull = new java.util.EnumMap<>(FaceChannel.class);
            json.child((String) number).child("pull").map()
                    .forEach((k, v) -> pull.put(FaceChannel.of((String) k), ((Number) v).doubleValue()));
            units.put((String) number, pull);
        }
    }

    /** extra: phần không thuộc FACS (nước mắt, đỏ mặt, mồ hôi...), ghi đè cả hai bên. */
    FacePose compile(String formula, JsonView extra) {
        double[][] sum = new double[FaceChannel.values().length][2];
        Set<FaceChannel> touched = EnumSet.noneOf(FaceChannel.class);
        for (String term : formula.isBlank() ? new String[0] : formula.split("\\+")) {
            Matcher m = TERM.matcher(term.trim());
            if (!m.matches() || !units.containsKey(m.group(2))) {
                throw new IllegalArgumentException("Mã AU sai: " + term + " trong " + formula);
            }
            double strength = INTENSITY.get(m.group(3));
            units.get(m.group(2)).forEach((channel, weight) -> {
                if (!m.group(1).equals("L")) sum[channel.ordinal()][0] += weight * strength;
                if (!m.group(1).equals("R")) sum[channel.ordinal()][1] += weight * strength;
                touched.add(channel);
            });
        }
        FacePose pose = new FacePose();
        for (FaceChannel c : touched) {
            for (int s = 0; s < 2; s++) {
                double v = sum[c.ordinal()][s];
                if (c.muscle()) v = Math.clamp(v, -1.0, 1.4);
                if (c == FaceChannel.EYELID) v = Math.max(0, 1 + v);
                pose.set(c, s, v);
            }
        }
        extra.map().forEach((k, v) -> pose.set(FaceChannel.of((String) k), ((Number) v).doubleValue()));
        return pose;
    }
}
