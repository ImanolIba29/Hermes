-- Primero crea los usuarios en Authentication → Users (marca "Auto Confirm User").
insert into "Usuarios" ("idUsuario", "nombreUs", rol)
select u.id, e.rol, e.rol
from (values ('10001','Gerente'), ('10002','Vendedor'), ('10003','Almacenista'), ('10004','Maestro Tostador')) e(num, rol)
join auth.users u on u.email = e.num || '@hermes.example';
