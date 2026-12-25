package dev.paperstage.actor.body;

import dev.paperstage.actor.pose.Part;
import dev.paperstage.actor.pose.Playing;
import dev.paperstage.math.Vec3;

import java.util.Map;

/**
 * Điều khiển từ bên ngoài, đè lên chuyển động tự sinh. Gameplay và cắt cảnh đều đi qua đây.
 * Chỗ nào null hoặc trống thì phần đó tự làm; bật hay tắt đều được pha mượt nên đổi lúc nào cũng được.
 * Điểm nhìn và đích tay tính bằng cm quanh chỗ đứng: x sang phải màn hình, y lên, z về phía máy quay.
 * pins: cơ thể tì, bám vào vật thật; mạnh hơn mọi thứ khác.
 * Chân là (rộng, nhấc, trước) như trong tư thế; bones là góc cộng thêm (cúi, quay, nghiêng).
 */
public record Control(Vec3 look, Vec3 handRight, Vec3 handLeft, Vec3 footRight, Vec3 footLeft,
                      Map<Integer, Vec3> bones, Map<Part, Playing> poses, Pins pins) {
    public static final Control NONE = new Control(null, null, null, null, null, Map.of(), Map.of(), null);

    public Control(Vec3 look, Vec3 handRight, Vec3 handLeft, Vec3 footRight, Vec3 footLeft, Map<Integer, Vec3> bones, Map<Part, Playing> poses) {
        this(look, handRight, handLeft, footRight, footLeft, bones, poses, null);
    }
}
