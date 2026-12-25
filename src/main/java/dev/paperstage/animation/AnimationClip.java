package dev.paperstage.animation;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Một chuyển động có tên (đi, đứng, đung đưa) gồm nhiều kênh. */
public final class AnimationClip {
    private final String name;
    private final double length;
    private final boolean loop;
    private final List<Track> tracks = new ArrayList<>();

    public AnimationClip(String name, double length, boolean loop) {
        if (length <= 0) throw new IllegalArgumentException("Độ dài chuyển động phải lớn hơn 0");
        this.name = name;
        this.length = length;
        this.loop = loop;
    }

    public String name() { return name; }
    public double length() { return length; }
    public boolean loop() { return loop; }
    public List<Track> tracks() { return Collections.unmodifiableList(tracks); }

    public Track track(String sheet, Channel channel) {
        for (Track t : tracks) if (t.sheet().equals(sheet) && t.channel() == channel) return t;
        Track created = new Track(sheet, channel);
        tracks.add(created);
        return created;
    }

    /** Cộng độ lệch tại thời điểm time vào pose, nhân với weight để hòa trộn hai chuyển động. */
    void addTo(Pose pose, double time, double weight) {
        double local = loop ? time % length : Math.min(time, length);
        for (Track track : tracks) pose.add(track.sheet(), track.channel(), track.sample(local) * weight);
    }
}
