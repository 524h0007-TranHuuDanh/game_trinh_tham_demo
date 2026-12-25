package dev.paperstage.spatial;

import dev.paperstage.math.Aabb;
import dev.paperstage.math.Vec3;

/** Khối nhìn của camera, gồm 6 mặt phẳng có pháp tuyến hướng vào trong. */
public final class Frustum {
    private final Vec3[] normals = new Vec3[6];
    private final double[] offsets = new double[6];

    public Frustum(Vec3 eye, Vec3 forward, Vec3 right, Vec3 up, double tanX, double tanY, double far) {
        setPlane(0, forward, eye);
        setPlane(1, forward.scale(-1), eye.add(forward.scale(far)));
        setPlane(2, right.add(forward.scale(tanX)), eye);
        setPlane(3, right.scale(-1).add(forward.scale(tanX)), eye);
        setPlane(4, up.add(forward.scale(tanY)), eye);
        setPlane(5, up.scale(-1).add(forward.scale(tanY)), eye);
    }

    /** Chỉ cần xét đỉnh hộp xa nhất theo hướng pháp tuyến của từng mặt. */
    public boolean sees(Aabb box) {
        for (int i = 0; i < normals.length; i++) {
            Vec3 n = normals[i];
            Vec3 corner = new Vec3(
                    n.x() > 0 ? box.max().x() : box.min().x(),
                    n.y() > 0 ? box.max().y() : box.min().y(),
                    n.z() > 0 ? box.max().z() : box.min().z());
            if (n.dot(corner) < offsets[i]) return false;
        }
        return true;
    }

    private void setPlane(int i, Vec3 normal, Vec3 point) {
        normals[i] = normal;
        offsets[i] = normal.dot(point);
    }
}
