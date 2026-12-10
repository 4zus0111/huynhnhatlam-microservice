package com.azus.room_service.service;

import com.azus.room_service.dto.RoomRequest;
import com.azus.room_service.dto.RoomResponse;

import java.util.List;

public interface RoomService {

    List<RoomResponse> getAllRooms();

    RoomResponse getRoomById(Long id);

    RoomResponse createRoom(RoomRequest request);

    RoomResponse updateRoom(Long id, RoomRequest request);

    void deleteRoom(Long id);

    RoomResponse updateStatus(Long id, String status);
}
