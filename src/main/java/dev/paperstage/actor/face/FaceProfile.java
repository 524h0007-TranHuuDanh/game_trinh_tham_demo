package dev.paperstage.actor.face;

import dev.paperstage.storage.JsonView;

/** Cách diễn của một khuôn mặt (mục face của hồ sơ); nhiều LiveFace dùng chung được. */
public final class FaceProfile {
    final Visemes visemes;
    /** Diễn mạnh hay kín đáo: nhân với mọi mức co cơ. */
    final double strength;
    /** Mở miệng ý tứ hay thoải mái. */
    final double jawOpening;
    final double seed;

    public FaceProfile(JsonView face, Visemes visemes) {
        this.visemes = visemes;
        strength = face.number("dien", 1);
        jawOpening = face.number("moHam", 1);
        seed = face.number("hat", 1);
    }
}
