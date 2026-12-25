package dev.paperstage.actor.pose;

/** Chỗ trên người mà bàn tay có thể tìm tới; vị trí thật được tính theo tư thế đang đứng. */
public enum Anchor {
    CHIN, EYES_ONE_HAND, WIPE_TEAR, MOUTH, EYES, HEART, HIP, BELLY, KNEE, NAPE, EAR,
    /** Miệng túi quần, ngón tay chúc xuống. */
    POCKET,
    /** Mặt món đồ đang cầm ở tay bên kia, để vuốt màn hình. */
    SCREEN,
    /** Sau gáy, lòng bàn tay đỡ lấy đầu: gối đầu lên tay. */
    BACK_HEAD;

    /** Những chỗ nằm trên đầu thì lòng bàn tay quay theo đầu chứ không theo ngực. */
    public boolean onHead() { return this == CHIN || this == EYES || this == EYES_ONE_HAND || this == WIPE_TEAR || this == MOUTH || this == NAPE || this == EAR || this == BACK_HEAD; }
}
