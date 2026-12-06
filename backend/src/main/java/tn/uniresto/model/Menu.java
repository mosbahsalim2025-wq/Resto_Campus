package tn.uniresto.model;

import tn.uniresto.model.enums.TypeService;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

public class Menu {

    private int idMenu;
    private LocalDate dateMenu;
    private TypeService service;
    private List<Repas> repas;

    public Menu() {
        this.repas = new ArrayList<>();
    }

    public Menu(int idMenu, LocalDate dateMenu, TypeService service, List<Repas> repas) {
        this.idMenu = idMenu;
        this.dateMenu = dateMenu;
        this.service = service;
        this.repas = repas != null ? repas : new ArrayList<>();
    }

    public int getIdMenu() {
        return idMenu;
    }

    public void setIdMenu(int idMenu) {
        this.idMenu = idMenu;
    }

    public LocalDate getDateMenu() {
        return dateMenu;
    }

    public void setDateMenu(LocalDate dateMenu) {
        this.dateMenu = dateMenu;
    }

    public TypeService getService() {
        return service;
    }

    public void setService(TypeService service) {
        this.service = service;
    }

    public List<Repas> getRepas() {
        return repas;
    }

    public void setRepas(List<Repas> repas) {
        this.repas = repas;
    }
}
