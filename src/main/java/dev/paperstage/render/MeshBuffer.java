package dev.paperstage.render;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Arrays;

/** Mảng đỉnh tự giãn. Mỗi đỉnh: vị trí(3) pháp tuyến(3) uv(2) trang(1) ô làm mờ(1). */
public final class MeshBuffer {
    public static final int FLOATS_PER_VERTEX = 10;

    private float[] data = new float[4096];
    private int length;
    private int[] indices = new int[1024];
    private int used;

    public void vertex(double... values) {
        if (length + FLOATS_PER_VERTEX > data.length) data = Arrays.copyOf(data, data.length * 2);
        for (double v : values) data[length++] = (float) v;
    }

    public int vertexCount() { return length / FLOATS_PER_VERTEX; }

    /** Ghi thêm một tam giác chỉ bằng số thứ tự đỉnh; đỉnh dùng chung thì chỉ nằm trong bộ nhớ một lần. */
    public void index(int vertex) {
        if (used == indices.length) indices = Arrays.copyOf(indices, used * 2);
        indices[used++] = vertex;
    }

    /**
     * Bản gọn cho lưới đứng yên: số đỉnh, số chỉ mục, rồi mỗi đỉnh 24 byte (vị trí 3 số thực, pháp tuyến 3 byte, trang 1 byte,
     * uv 2 số 16 bit, ô làm mờ 1 số thực), rồi chỉ mục 32 bit. Nhẹ hơn liệt kê từng tam giác chừng năm lần.
     */
    public byte[] toIndexedBytes() {
        int count = vertexCount();
        ByteBuffer out = ByteBuffer.allocate(8 + count * 24 + used * 4).order(ByteOrder.LITTLE_ENDIAN).putInt(count).putInt(used);
        for (int i = 0; i < length; i += FLOATS_PER_VERTEX) {
            out.putFloat(data[i]).putFloat(data[i + 1]).putFloat(data[i + 2]);
            for (int k = 3; k < 6; k++) out.put((byte) Math.round(Math.clamp(data[i + k], -1f, 1f) * 127));
            out.put((byte) data[i + 8]);
            for (int k = 6; k < 8; k++) out.putShort((short) Math.round(Math.clamp(data[i + k], 0f, 1f) * 65535));
            out.putFloat(data[i + 9]);
        }
        for (int i = 0; i < used; i++) out.putInt(indices[i]);
        return out.array();
    }

    public byte[] toBytes() {
        ByteBuffer buffer = ByteBuffer.allocate(length * 4).order(ByteOrder.LITTLE_ENDIAN);
        buffer.asFloatBuffer().put(data, 0, length);
        return buffer.array();
    }
}
