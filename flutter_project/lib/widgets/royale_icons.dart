import 'package:flutter/material.dart';
import '../engine/ludo_engine.dart';

enum RoyaleIconKind {
  computer,
  passNPlay,
  onlineRoom,
  settings,
}

class RoyaleVectorIcon extends StatelessWidget {
  final RoyaleIconKind kind;
  final double size;

  const RoyaleVectorIcon({
    super.key,
    required this.kind,
    this.size = 44,
  });

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size.square(size),
      painter: _RoyaleIconPainter(kind),
    );
  }
}

class _RoyaleIconPainter extends CustomPainter {
  final RoyaleIconKind kind;
  const _RoyaleIconPainter(this.kind);

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 64.0;
    canvas.save();
    canvas.scale(s, s);

    const goldGrad = LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: [Color(0xFFFEF08A), Color(0xFFFACC15), Color(0xFFB45309)],
    );
    final goldPaint = Paint()
      ..shader = goldGrad.createShader(const Rect.fromLTWH(8, 8, 48, 48));
    final strokePaint = Paint()
      ..color = const Color(0xFF78350F)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.0
      ..strokeJoin = StrokeJoin.round;

    switch (kind) {
      case RoyaleIconKind.computer:
        final crown = Path()
          ..moveTo(22, 15)
          ..lineTo(25, 8)
          ..lineTo(32, 12)
          ..lineTo(39, 8)
          ..lineTo(42, 15)
          ..close();
        canvas.drawPath(crown, goldPaint);
        canvas.drawPath(crown, strokePaint);
        final monitor = RRect.fromRectAndRadius(const Rect.fromLTWH(8, 15, 48, 34), const Radius.circular(8));
        canvas.drawRRect(monitor, goldPaint);
        canvas.drawRRect(monitor, strokePaint);
        final screen = RRect.fromRectAndRadius(const Rect.fromLTWH(12, 19, 40, 26), const Radius.circular(5));
        canvas.drawRRect(
          screen,
          Paint()
            ..shader = const LinearGradient(
              colors: [Color(0xFF0EA5E9), Color(0xFF1D4ED8), Color(0xFF091540)],
            ).createShader(const Rect.fromLTWH(12, 19, 40, 26)),
        );
        final eyePaint = Paint()..color = const Color(0xFF7DD3FC);
        canvas.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(20, 27, 7, 8), const Radius.circular(3.5)), eyePaint);
        canvas.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(37, 27, 7, 8), const Radius.circular(3.5)), eyePaint);
        canvas.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(20, 53, 24, 5), const Radius.circular(2.5)), goldPaint);
        break;

      case RoyaleIconKind.passNPlay:
        canvas.drawOval(const Rect.fromLTWH(10, 44, 44, 12), goldPaint);
        canvas.drawOval(const Rect.fromLTWH(14, 46, 36, 8), Paint()..color = const Color(0xFF0F2A6B));
        final leftBody = Path()
          ..moveTo(13, 48)
          ..lineTo(18, 29)
          ..lineTo(26, 29)
          ..lineTo(31, 48)
          ..close();
        final emeraldPaint = Paint()..color = const Color(0xFF10B981);
        canvas.drawCircle(const Offset(22, 21), 7.5, emeraldPaint);
        canvas.drawPath(leftBody, emeraldPaint);
        final rightBody = Path()
          ..moveTo(33, 48)
          ..lineTo(38, 29)
          ..lineTo(46, 29)
          ..lineTo(51, 48)
          ..close();
        final crimsonPaint = Paint()..color = const Color(0xFFEF4444);
        canvas.drawCircle(const Offset(42, 21), 7.5, crimsonPaint);
        canvas.drawPath(rightBody, crimsonPaint);
        canvas.drawCircle(const Offset(22, 21), 7.5, Paint()..color = const Color(0xFFFACC15)..style = PaintingStyle.stroke..strokeWidth = 2);
        canvas.drawCircle(const Offset(42, 21), 7.5, Paint()..color = const Color(0xFFFACC15)..style = PaintingStyle.stroke..strokeWidth = 2);
        break;

      case RoyaleIconKind.onlineRoom:
        final arcPaint = Paint()
          ..color = const Color(0xFFFEF08A)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2.8
          ..strokeCap = StrokeCap.round;
        canvas.drawArc(const Rect.fromLTWH(14, 8, 36, 16), 3.6, 2.2, false, arcPaint);
        canvas.drawCircle(
          const Offset(32, 36),
          19,
          Paint()
            ..shader = const RadialGradient(
              colors: [Color(0xFF7DD3FC), Color(0xFF2563EB), Color(0xFF091540)],
            ).createShader(const Rect.fromLTWH(13, 17, 38, 38)),
        );
        canvas.drawCircle(const Offset(32, 36), 19, Paint()..shader = goldGrad.createShader(const Rect.fromLTWH(13, 17, 38, 38))..style = PaintingStyle.stroke..strokeWidth = 2.6);
        final gridPaint = Paint()
          ..color = const Color(0xFFFDE047)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.6;
        canvas.drawOval(const Rect.fromLTWH(23, 17, 18, 38), gridPaint);
        canvas.drawLine(const Offset(13.5, 36), const Offset(50.5, 36), gridPaint);
        break;

      case RoyaleIconKind.settings:
        final gearRing = Paint()
          ..shader = goldGrad.createShader(const Rect.fromLTWH(8, 8, 48, 48))
          ..style = PaintingStyle.stroke
          ..strokeWidth = 10;
        canvas.drawCircle(const Offset(32, 32), 18, gearRing);
        for (int i = 0; i < 8; i++) {
          canvas.save();
          canvas.translate(32, 32);
          canvas.rotate(i * 3.14159265 / 4);
          canvas.drawRRect(
            RRect.fromRectAndRadius(const Rect.fromLTWH(-4, -27, 8, 9), const Radius.circular(2.5)),
            goldPaint,
          );
          canvas.restore();
        }
        canvas.drawCircle(const Offset(32, 32), 11, Paint()..color = const Color(0xFF1E3A8A));
        canvas.drawCircle(const Offset(32, 32), 5, Paint()..color = const Color(0xFF7DD3FC));
        break;
    }

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _RoyaleIconPainter oldDelegate) => oldDelegate.kind != kind;
}

class RoyaleTokenDot extends StatelessWidget {
  final PlayerColor color;
  final double size;

  const RoyaleTokenDot({super.key, required this.color, this.size = 24});

  @override
  Widget build(BuildContext context) {
    final fill = switch (color) {
      PlayerColor.red => const Color(0xFFEF4444),
      PlayerColor.green => const Color(0xFF16A34A),
      PlayerColor.yellow => const Color(0xFFFACC15),
      PlayerColor.blue => const Color(0xFF2563EB),
    };
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: fill,
        border: Border.all(color: Colors.white, width: 2),
        boxShadow: const [BoxShadow(color: Color(0x66000000), blurRadius: 4, offset: Offset(0, 2))],
      ),
    );
  }
}
