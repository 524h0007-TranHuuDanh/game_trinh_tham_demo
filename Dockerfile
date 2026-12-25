# Biên dịch bằng JDK, chạy bằng JRE. Engine không dùng thư viện ngoài nên không tải gì thêm ngoài hai ảnh Java.
FROM eclipse-temurin:21-jdk AS build
WORKDIR /src
COPY src/main ./main
RUN mkdir /out \
 && find main/java -name '*.java' > sources.txt \
 && javac -proc:none -encoding UTF-8 -d /out @sources.txt \
 && cp -r main/resources/. /out/

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /out ./classes
# Bản dữ liệu mặc định; docker compose gắn thư mục data của bạn đè lên.
COPY data ./data
EXPOSE 8090
# Dữ liệu thật chỉ chừng 100 MB: giới hạn 1 GB và cứ 30 giây dọn rác, trả RAM lại cho máy.
ENTRYPOINT ["java", "-Xms64m", "-Xmx1g", "-XX:+UseG1GC", "-XX:MinHeapFreeRatio=10", "-XX:MaxHeapFreeRatio=30", "-XX:G1PeriodicGCInterval=30000", "-Djava.awt.headless=true", "-Dstdout.encoding=UTF-8", "-Dstderr.encoding=UTF-8", "-Dbind=0.0.0.0", "-Dproject=/app", "-cp", "/app/classes", "dev.paperstage.App"]
